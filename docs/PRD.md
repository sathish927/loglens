# Product and UX

## Audience and goal
Project evaluators, recruiters and engineers. In 10 seconds they should know it turns messy logs into a
diagnosis; in 60 seconds they should have seen how.

## UX flow (one page)
Story arc: chaos -> order -> proof -> build -> outcome.

| # | id | Purpose | Interaction |
|---|----|---------|-------------|
| 1 | overview | Name and promise | Lettering inflates; glass dashboard tilts to pointer |
| 2 | problem | Why it matters | Raw log lines drift in disorder, then snap into JSON |
| 3 | pipeline | How it works | Pinned: a log drop travels Ingest > Classify > Detect > Alert |
| 4 | demo | Proof | Visitor presses "Trigger error spike" and watches diagnosis |
| 5 | features | Six objectives | Glass cards; open one for detail |
| 6 | stack | AWS services | Select a service to light its place in the architecture |
| 7 | impact | Close | Liquid settles into the ring; final call to action |

Section 4 is an addition to the reference: it is what makes the site interactive rather than a poster.
Nav: Overview, Pipeline, Features, Tech Stack, Impact, Get Started. Active pill slides between items.
"Explore pipeline" scrolls to 3. "Watch demo" scrolls to 4 (swap to a video dialog only if a video exists).
"Get started" and "Build a more resilient system" link to the GitHub repo (URL in an env variable).

## Copy
Hero: LogLens / Turn chaos into clarity. / Structured log analytics and automated root-cause diagnostics pipeline
Problem: Unstructured logs. Recurring outages. / Scattered log files and manual correlation slow down
incident resolution, letting critical issues escalate.
Solution: Our solution / A deterministic log diagnostics pipeline on AWS. / Ingest. Classify. Detect. Diagnose.
Stages: Ingest (JSON logs); Classify (severity and component); Detect (spikes and patterns); Alert and diagnose
Objectives: Canonical JSON logging schema; Ingest and store (S3 under 5 GB); Classify logs (severity,
component, taxonomy); Detect recurring failures and spikes; Emit alerts and diagnostic summaries;
Apply retention and least-privilege access (plus pipeline monitoring)
Stack: EC2, S3, DynamoDB, SNS, IAM
Impact: Faster diagnoses. Higher uptime. / A rule-based, automated approach to keep your systems resilient.

## Demo behaviour
Client-side, on a bundled sample log file, running the same rules as docs/PIPELINE.md.
States: healthy -> events streaming -> spike detected -> root cause shown (Auth Service, token timeout)
-> digest preview. Reset button. Label: "Sample data, runs in your browser".
The reference values +243% and 98.7% are illustrative: compute the spike from the sample data and
show coverage only if you can define and calculate it.
