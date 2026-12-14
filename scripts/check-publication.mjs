// Read-only publication diagnostics. No credentials or account data are requested.
const site = 'https://milenamazza.github.io/secret_santa/'
const api = 'https://api.github.com/repos/milenamazza/secret_santa'
let updated = false
let failed = false
async function get(url) {
  return fetch(url, {
    headers: { 'User-Agent': 'secret-santa-publication-check', 'Cache-Control': 'no-cache' },
    signal: AbortSignal.timeout(15000),
  })
}
const checks = [
  ...(process.argv.includes('--cache-probe')
    ? [
        async () => {
          for (const [name, url] of [
            ['normal', site],
            ['fresh', site + '?_elfi_reload=' + Date.now()],
            ['index', site + 'index.html'],
          ]) {
            const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
            const body = await response.text()
            console.log(
              JSON.stringify({
                check: 'cache_probe',
                name,
                status: response.status,
                bytes: body.length,
                headers: Object.fromEntries(
                  [
                    'cache-control',
                    'content-type',
                    'content-length',
                    'content-encoding',
                    'age',
                    'etag',
                    'last-modified',
                  ].map((key) => [key, response.headers.get(key)]),
                ),
                prefix: body.slice(0, 100),
              }),
            )
          }
        },
      ]
    : []),
  async () => {
    const response = await get(site + '?check=' + Date.now())
    const html = await response.text()
    const src = html.match(/<script[^>]+src=["']([^"']+)["']/)?.[1]
    console.log(
      JSON.stringify({
        check: 'site',
        status: response.status,
        asset: src ?? null,
        cacheControl: response.headers.get('cache-control'),
        age: response.headers.get('age'),
        startupRecovery: html.includes('elfi:ready'),
      }),
    )
    if (!src)
      console.log(
        JSON.stringify({
          check: 'unexpected_html',
          length: html.length,
          title: html.match(/<title>(.*?)<\/title>/s)?.[1],
          excerpt: html.slice(0, 1800),
        }),
      )
    if (response.ok && src) {
      const asset = await get(new URL(src, site))
      const js = await asset.text()
      updated =
        asset.ok &&
        js.includes('Ho un codice') &&
        js.includes('Elimina Secret Santa') &&
        (!process.argv.includes('--expect-startup') || html.includes('elfi:ready'))
      console.log(
        JSON.stringify({
          check: 'published_features',
          status: asset.status,
          sharedCode: js.includes('Ho un codice'),
          deleteEvent: js.includes('Elimina Secret Santa'),
          realBackend: js.includes('xwszbumyiiqvscdlyfbb.supabase.co'),
        }),
      )
    }
  },
  async () => {
    const response = await get(api + '/actions/workflows/deploy.yml/runs?per_page=3')
    const data = await response.json()
    console.log(
      JSON.stringify({
        check: 'deployments',
        status: response.status,
        runs:
          data.workflow_runs?.map(
            ({ id, status, conclusion, head_sha, head_branch, html_url }) => ({
              id,
              status,
              conclusion,
              commit: head_sha.slice(0, 7),
              branch: head_branch,
              url: html_url,
            }),
          ) ?? [],
      }),
    )
    const latest = data.workflow_runs?.[0]
    failed = latest?.conclusion === 'failure'
    if (latest?.status === 'in_progress') {
      const progressResponse = await get(api + `/actions/runs/${latest.id}/jobs`)
      const progress = await progressResponse.json()
      console.log(
        JSON.stringify({
          check: 'progress',
          jobs:
            progress.jobs?.map((job) => ({
              name: job.name,
              status: job.status,
              conclusion: job.conclusion,
              step: job.steps?.find((step) => step.status === 'in_progress')?.name,
            })) ?? [],
        }),
      )
    }
    if (latest?.conclusion === 'failure') {
      const jobsResponse = await get(api + `/actions/runs/${latest.id}/jobs`)
      const jobs = await jobsResponse.json()
      console.log(
        JSON.stringify({
          check: 'failed_jobs',
          status: jobsResponse.status,
          jobs:
            jobs.jobs
              ?.filter((job) => job.conclusion === 'failure')
              .map((job) => ({
                id: job.id,
                name: job.name,
                url: job.html_url,
                steps: job.steps
                  ?.filter((step) => step.conclusion === 'failure')
                  .map((step) => step.name),
              })) ?? [],
        }),
      )
      for (const job of jobs.jobs?.filter((job) => job.conclusion === 'failure') ?? []) {
        if (!job.check_run_url) continue
        const annotationResponse = await get(job.check_run_url + '/annotations')
        const annotations = await annotationResponse.json()
        console.log(
          JSON.stringify({
            check: 'deployment_errors',
            status: annotationResponse.status,
            messages: Array.isArray(annotations) ? annotations.map((entry) => entry.message) : [],
          }),
        )
        const blocked = Array.isArray(annotations)
          ? annotations
              .map((entry) => entry.message)
              .join('\n')
              .match(/Please cancel ([0-9a-f]{40})/)?.[1]
          : null
        if (blocked) {
          const blockedResponse = await get(api + `/pages/deployments/${blocked}`)
          const blockedStatus = await blockedResponse.json()
          console.log(
            JSON.stringify({
              check: 'blocking_deployment',
              commit: blocked.slice(0, 7),
              status: blockedResponse.status,
              state: blockedStatus.status,
            }),
          )
        }
      }
    }
  },
]
for (let round = 0; round < (process.argv.includes('--watch') ? 15 : 1); round++) {
  for (const result of await Promise.allSettled(checks.map((check) => check()))) {
    if (result.status === 'rejected') {
      console.log(JSON.stringify({ networkError: result.reason.cause?.code || result.reason.name }))
      process.exitCode = 1
    }
  }
  if (updated || failed || !process.argv.includes('--watch')) break
  await new Promise((resolve) => setTimeout(resolve, 20000))
}
if (!updated) process.exitCode = 1
