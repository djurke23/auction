export type Mutation = { meta: { changes: number } }
export type SQL = {
  bind(...values: (number | string)[]): SQL
  first<T>(): Promise<T | null>
  all<T>(): Promise<{ results: T[] }>
  run(): Promise<Mutation>
}
export type DB = { prepare(sql: string): SQL; batch(queries: SQL[]): Promise<Mutation[]> }
