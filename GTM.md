# Go-to-market plan

## First users

Start with developers and project builders who pay for LLM APIs and can look up their monthly token usage. The three conversations include people who paid for API credits or usage, chose models based on the task, and changed their behavior after seeing unexpected usage or expense. They raised data and key safety, accurate inputs and prices, and seeing the savings from a specific model switch. [Customer conversations](CUSTOMER_CONVERSATIONS.md)

**Assumption to test.** People already paying for a supported OpenAI or Groq model are the best first fit because they can compare the estimate with a real workload. Treat Claude and Gemini feedback as discovery while those providers are outside the current pricing catalog. [Pricing sources](PRICING_SOURCES.md)

## Where to reach them

**Channel assumptions to test.** Start with permission-based WhatsApp or direct messages to people who already use paid APIs. Try relevant developer and indie-builder communities where the rules allow product feedback posts. Use direct email for relevant contacts who welcome outreach. These are proposed channels.

## First 10 outreach steps

1. Write a short invitation asking whether the person pays for an LLM API and would review an estimate for a real workload.
2. Prepare a share link from a synthetic workload to demonstrate the savings breakdown without sharing anyone's billing data.
3. Invite the people from the recorded conversations to try the estimator if their workload uses a supported model.
4. Ask willing participants to suggest another person who pays for a supported LLM API and might be open to feedback.
5. Identify developer community threads where people are already discussing model choice or token bills.
6. Post the demonstration in a relevant community that permits feedback requests, with the supported models and no-key requirement stated.
7. Try the same short invitation by direct email with relevant contacts who welcome it.
8. Guide willing testers through entering aggregate usage from their provider dashboard, and ask them to leave out keys and customer data.
9. Ask testers to compare the list-price baseline with their bill and explain any mismatch or model switch they would hesitate to try.
10. Record the feedback by channel, group recurring blockers, and choose the next outreach channel based on completed estimates and feedback quality.

## What to measure

Track invitations and replies by channel, paid-API users with a supported model, completed estimates among invited testers, and the share of completed estimates that leads to follow-up feedback. Record which inputs were hard to find, whether the estimate and bill differed, and whether testers understood the lower-model savings and their quality trade-offs. Collect this as pilot feedback until product telemetry exists. [Metrics to track](METRICS.md)
