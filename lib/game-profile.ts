// React Router can invoke a loader separately for .data and HTML. Only
// prerendering shares a snapshot. Development must keep reading live data.
export function gameProfile<T>(baseUrl: string | undefined) {
  let snapshot: Promise<T> | undefined

  async function read(): Promise<T> {
    const response = await fetch(`${baseUrl}/api/profile-summary`)
    if (!response.ok)
      throw new Error(`Profile request failed (${response.status})`)
    return response.json()
  }

  return () => {
    if (!import.meta.env.PROD) return read()
    snapshot ??= read()
    return snapshot
  }
}
