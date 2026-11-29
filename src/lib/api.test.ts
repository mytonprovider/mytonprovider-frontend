import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiError, fetchProviders } from "./api"
import { apiStable } from "./fixtures"

const signal = () => new AbortController().signal

const page = (count: number) => ({ providers: Array.from({ length: count }, () => apiStable) })

const respondWith = (bodies: unknown[]) => {
  const calls: string[] = []
  const fetchStub = vi.fn((_url: string, init: RequestInit) => {
    calls.push(typeof init.body === "string" ? init.body : "")
    const body = bodies[calls.length - 1] ?? { providers: [] }
    return Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))
  })
  vi.stubGlobal("fetch", fetchStub)
  return calls
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("fetchProviders", () => {
  it("walks pages until the catalog runs out, moving the offset", async () => {
    const calls = respondWith([page(200), page(200), page(7)])

    await expect(fetchProviders(signal())).resolves.toHaveLength(407)
    expect(calls.map((body) => (JSON.parse(body) as { offset: number }).offset)).toEqual([0, 200, 400])
  })

  it("stops walking once the cap is reached", async () => {
    const calls = respondWith(Array.from({ length: 40 }, () => page(200)))

    await expect(fetchProviders(signal())).resolves.toHaveLength(5000)
    expect(calls).toHaveLength(25)
  })

  it("keeps walking pages when the catalog mixes in entries it cannot use", async () => {
    const dirty = { providers: [...Array.from({ length: 197 }, () => apiStable), {}, {}, {}] }
    const calls = respondWith([dirty, page(50)])

    await expect(fetchProviders(signal())).resolves.toHaveLength(247)
    expect(calls.map((body) => (JSON.parse(body) as { offset: number }).offset)).toEqual([0, 200])
  })

  it("reports the status code when the catalog refuses", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("rate limited", { status: 429 })))

    await expect(fetchProviders(signal())).rejects.toBeInstanceOf(ApiError)
    await expect(fetchProviders(signal())).rejects.toMatchObject({ status: 429 })
  })

  it("refuses an answer that is not shaped like a catalog", async () => {
    respondWith([{ providers: "unexpected" }])

    await expect(fetchProviders(signal())).rejects.toThrow("unexpected providers response shape")
  })
})

describe("API address", () => {
  const requestedOn = async (content?: string | null) => {
    if (content !== undefined) {
      vi.stubGlobal("document", {
        querySelector: (selector: string) => (selector === 'meta[name="api-url"]' && content !== null ? { content } : null),
      })
    }
    const urls: string[] = []
    vi.stubGlobal("fetch", (url: string) => {
      urls.push(url)
      return Promise.resolve(new Response(JSON.stringify({ providers: [] }), { status: 200 }))
    })
    vi.resetModules()
    await (await import("./api")).fetchProviders(signal())
    return urls[0]
  }

  it("takes the address the page carries", async () => {
    expect(await requestedOn("https://dev.mytonprovider.org/api/v1")).toBe(
      "https://dev.mytonprovider.org/api/v1/providers/search",
    )
  })

  it("falls back to the production backend when the page names none, an empty one or there is no page", async () => {
    const production = "https://mytonprovider.org/api/v1/providers/search"
    expect(await requestedOn(null)).toBe(production)
    expect(await requestedOn("")).toBe(production)
    vi.unstubAllGlobals()
    expect(await requestedOn()).toBe(production)
  })
})
