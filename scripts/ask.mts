// Questions typed at the terminal.
import { createInterface } from "node:readline"
import { Writable } from "node:stream"

let hidden = false
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk)
    done()
  },
})
let terminal: ReturnType<typeof createInterface> | undefined

export function ask(question: string, secret = false) {
  if (!terminal) {
    terminal = createInterface({ input: process.stdin, output, terminal: true })
    terminal.on("SIGINT", () => process.exit(1))
  }
  return new Promise<string>((resolve) => {
    terminal!.question(`${question}: `, (answer) => {
      if (secret) process.stdout.write("\n")
      hidden = false
      resolve(answer.trim())
    })
    // Set after the question is shown, so only the typing is hidden.
    hidden = secret
  })
}

export const done = () => terminal?.close()
