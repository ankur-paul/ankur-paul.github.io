// npm run llm:ping -- "<msg>" [--force-fallback]: streams one reply and prints which provider answered.
import "./load-env";
import Anthropic from "@anthropic-ai/sdk";
import { chat, type Adapter } from "@/lib/llm";

const args = process.argv.slice(2);
const forceFallback = args.includes("--force-fallback");
const message = args.filter((a) => a !== "--force-fallback").join(" ").trim();
if (!message) {
  console.error('Usage: npm run llm:ping -- "<msg>" [--force-fallback]');
  process.exit(1);
}

/** A Claude adapter that fails the way an overloaded API does, before sending anything. */
const overloadedClaude: Adapter = async function* () {
  throw Anthropic.APIError.generate(
    529,
    { type: "error", error: { type: "overloaded_error", message: "forced by --force-fallback" } },
    "forced by --force-fallback",
    new Headers(),
  );
};

async function main() {
  const events = chat(
    { system: "You are a helpful assistant. Keep replies short.", messages: [{ role: "user", parts: [{ type: "text", text: message }] }], tools: [] },
    forceFallback ? { claude: overloadedClaude } : {},
  );
  for await (const event of events) {
    if (event.type === "text") process.stdout.write(event.delta);
    if (event.type === "done") {
      console.log(`\n\nprovider: ${event.provider}  stop: ${event.stopReason}  tokens: ${event.usage.input} in / ${event.usage.output} out`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
