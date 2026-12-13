export interface DrawMember {
  id: string
}
export interface DrawExclusion {
  giverId: string
  receiverId: string
}
export interface Assignment {
  giverId: string
  receiverId: string
}

/** Unbiased bounded integer using rejection sampling, backed by Web Crypto. */
function randomIndex(bound: number): number {
  const limit = Math.floor(0x100000000 / bound) * bound
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % bound
}
function shuffled<T>(values: T[]): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Randomized bipartite matching. Finds a perfect matching whenever one exists.
 * Valid matchings are randomized, not claimed to be uniformly distributed.
 * This module runs on the server; its demo use contains only fictional people.
 */
export function drawAssignments(members: DrawMember[], exclusions: DrawExclusion[]): Assignment[] {
  if (members.length < 3) throw new Error('Servono almeno 3 partecipanti confermati.')
  if (members.length > 80) throw new Error('Sono supportati al massimo 80 partecipanti.')
  const ids = members.map((m) => m.id)
  if (new Set(ids).size !== ids.length) throw new Error('Elenco dei partecipanti non valido.')
  const forbidden = new Set(exclusions.map((e) => `${e.giverId}:${e.receiverId}`))
  const edges = new Map(
    ids.map((id) => [
      id,
      shuffled(ids.filter((other) => other !== id && !forbidden.has(`${id}:${other}`))),
    ]),
  )
  const receiverToGiver = new Map<string, string>()
  function match(giver: string, visited: Set<string>): boolean {
    for (const receiver of edges.get(giver) ?? []) {
      if (visited.has(receiver)) continue
      visited.add(receiver)
      const current = receiverToGiver.get(receiver)
      if (!current || match(current, visited)) {
        receiverToGiver.set(receiver, giver)
        return true
      }
    }
    return false
  }
  for (const giver of shuffled(ids)) {
    if (!match(giver, new Set())) {
      throw new Error(
        'Queste esclusioni non permettono un’estrazione. Modifica le regole e riprova.',
      )
    }
  }
  return [...receiverToGiver].map(([receiverId, giverId]) => ({ giverId, receiverId }))
}
