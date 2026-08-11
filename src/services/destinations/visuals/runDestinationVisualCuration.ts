import { pathToFileURL } from 'node:url'

import { prisma } from '@/db/client'
import { DestinationVisualCurationService } from '@/services/destinations/visuals/destinationVisualCurationService'

export async function runDestinationVisualCurationCli(args: string[]): Promise<number> {
  const unsupportedArguments = args.filter((argument) => argument !== '--dry-run')
  if (unsupportedArguments.length > 0) {
    process.stderr.write(`Unsupported arguments: ${unsupportedArguments.join(', ')}\n`)
    return 1
  }

  const report = await new DestinationVisualCurationService().run({
    dryRun: args.includes('--dry-run'),
  })
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  return 0
}

async function main() {
  try {
    process.exitCode = await runDestinationVisualCurationCli(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main()
}
