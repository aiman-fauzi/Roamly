import { pathToFileURL } from 'node:url'

import {
  disconnectKualaLumpurExpansionImportDatabase,
  runKualaLumpurExpansionImport,
} from '@/services/destinations/curated/kualaLumpurExpansionImportService'

export async function runKualaLumpurExpansionImportCli(args: string[]): Promise<number> {
  const unsupported = args.filter((argument) => argument !== '--dry-run' && argument !== '--commit')
  if (unsupported.length > 0) {
    process.stderr.write(`Unsupported arguments: ${unsupported.join(', ')}\n`)
    return 1
  }
  if (args.includes('--dry-run') && args.includes('--commit')) {
    process.stderr.write('Pass either --dry-run or --commit, not both.\n')
    return 1
  }

  const report = await runKualaLumpurExpansionImport({
    commit: args.includes('--commit'),
    dryRun: !args.includes('--commit'),
  })
  process.stdout.write(
    `${JSON.stringify(
      {
        dataset: 'kuala-lumpur-expansion-2026-08',
        mode: report.dryRun ? 'dry-run' : 'commit',
        report,
      },
      null,
      2
    )}\n`
  )
  return report.failedCount > 0 || report.errorSummary ? 1 : 0
}

async function main() {
  try {
    process.exitCode = await runKualaLumpurExpansionImportCli(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  } finally {
    await disconnectKualaLumpurExpansionImportDatabase()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main()
}
