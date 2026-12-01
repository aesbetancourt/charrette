## The question

An interviewer says: "Our users search with filters. We want them to type what they need in plain words. Design it." This question is now common, and it is really two questions. The first is about the product. The second is about the system.

This page uses one example: **Nest**, a site to find an apartment. Today, users select a price, a number of rooms, and a district. The new feature accepts a request such as this:

> "A quiet two-bedroom apartment near a good school, not too far from the center, with a landlord who accepts dogs. Not too expensive."

The method works for any feature that turns plain words into an action. Read [Building with language models](/learn/llm-systems) first.

## Start with the user flow

Do not draw a box before you can tell the story of one user. Say it aloud in five or six steps, and include a failure:

1. The user types the request.
2. The app shows how it understood the request, as filters that the user can change.
3. The app states its assumptions: "Near a school means less than 800 meters."
4. The user corrects one filter and sees the first results.
5. Each result says why it matches.
6. **Failure:** the app has no data on noise. It says so, and it offers the nearest thing: "not on a main road".

Then ask: "Does this flow match what you expect?" This is the buy-in of [the interview format](/learn/interview-format). Each step now points to a part of the system.

Step 2 is the key decision. A chat that returns results with no explanation hides its mistakes. Visible filters let the user find a mistake in one second, and fix it without a second model call.

## Draw the line between model and code

Say this sentence early: **the model interprets, the code searches, and the user confirms.**

| Task                                       | Who does it | Why                                                |
| ------------------------------------------ | ----------- | -------------------------------------------------- |
| Read the request and propose filters       | Model       | Language is what it is good at                     |
| Check that each filter and value exists    | Code        | A schema check is exact                            |
| Find the apartments                        | Code        | An index is fast, cheap, and does not invent       |
| Sort the results                           | Code        | The order must be the same for the same input      |
| Decide what the user can see               | Code        | Permissions are never in a prompt                  |
| Write one sentence on why a result matches | Either      | A template is enough in many cases                 |
| Accept the interpretation                  | User        | Only the user knows what "not too expensive" means |

With this line, one normal search needs **one** model call. You can test it, estimate its cost, and put a limit on its time. The model never writes an apartment into the list, so it cannot invent one. It can still choose a wrong filter, so you test that.

This is a [workflow, not an agent](/learn/ai-agents#workflow-or-agent). Say why: the steps are known. An agent is useful only when the next step depends on the last result, for example when a search gives no results and several sources can help.

## From plain words to filters

The model gets the request and a **catalog**: the filters that exist, their types, and their allowed values. It returns [structured output](/learn/llm-systems#structured-output):

```json
{
  "filters": [
    { "field": "bedrooms", "op": "=", "value": 2, "from": "two-bedroom" },
    { "field": "school_distance_m", "op": "<=", "value": 800, "from": "near a good school" }
  ],
  "assumptions": [{ "term": "near", "meaning": "800 meters or less" }],
  "unsupported": ["quiet"],
  "question": null
}
```

Four details make this safe:

- **`from` quotes the request.** Code can check that the quoted words are in the request. A filter with no source is probably invented.
- **`unsupported` gives the model a correct way to fail.** With no such field, the model forces "quiet" into a filter that does not mean quiet.
- **The code validates each field and value.** On an error, it [repairs once](/learn/llm-systems#when-the-model-fails) and then opens the normal filters.
- **The catalog is small.** For a field with thousands of values, such as a street, the model returns text. Code then looks up the correct value.

The old filter search stays. It is the fallback when the model fails, and it runs the new filters too.

## Vague, missing, and impossible

The hard part of this question is not the model. It is the words. Find these words in the prompt and name each one. Most candidates do not.

| Kind                | Example                          | What the system does                                             |
| ------------------- | -------------------------------- | ---------------------------------------------------------------- |
| Vague, low cost     | "near", "not too far"            | Use a default, show it, and let the user change it               |
| Vague, high cost    | "not too expensive"              | Ask one question, because a wrong guess removes good results     |
| Relative to a user  | "near my office"                 | Use saved data, or ask                                           |
| No data             | "quiet"                          | Say so, and offer the nearest filter. Never ignore it in silence |
| Conflict            | "cheap" and "best district"      | Show the results of each side, and let the user choose           |
| Changes with time   | "free right now"                 | Show the date of each fact                                       |
| Outside the product | "with no people of one religion" | Refuse in code. A rule of law is never only in a prompt          |

Ask a question only when the answer changes the results a lot. Three questions before the first result are a form, and the user wanted to leave the form.

## The first design

```diagram
{
  "nodes": [
    { "id": "user", "label": "User", "shape": "person", "col": 0, "row": 0.5 },
    { "id": "api", "label": "Search API", "shape": "box", "col": 1, "row": 0.5 },
    { "id": "interpreter", "label": "Interpreter\n(one model call)", "shape": "module", "col": 2, "row": 0 },
    { "id": "model", "label": "Model provider", "shape": "external", "col": 3, "row": 0 },
    { "id": "search", "label": "Search service\n(validate, search, sort)", "shape": "module", "col": 2, "row": 1 },
    { "id": "index", "label": "Listings index", "shape": "store", "col": 3, "row": 1 },
    { "id": "sources", "label": "Source gateway\n(cache, limits, budget)", "shape": "box", "col": 2, "row": 2 },
    { "id": "paid", "label": "Paid sources\n(commute, schools)", "shape": "external", "col": 3, "row": 2 }
  ],
  "edges": [
    { "from": "user", "to": "api", "label": "request" },
    { "from": "api", "to": "interpreter", "label": "words" },
    { "from": "interpreter", "to": "model", "label": "prompt" },
    { "from": "api", "to": "search", "label": "filters" },
    { "from": "search", "to": "index", "label": "query" },
    { "from": "search", "to": "sources", "label": "best 20" },
    { "from": "sources", "to": "paid", "label": "parallel" }
  ]
}
```

The interpreter and the search are separate. You can change the model with no change to the search, and you can test the search with no model.

The search has two stages. The index makes a list fast and at almost no cost. The paid sources then add facts to the best 20 results only. This is the decision that controls the cost.

Slow sources must not block the page. Send the index results first, and add the slow facts as they arrive. [Limits, queues, and budgets](/learn/ai-capacity) covers this part.

## The numbers

State each number as an assumption. Assume 20,000 searches each day, 1,500 input tokens, and 300 output tokens. Assume $1 for a million input tokens and $5 for a million output tokens.

| Part                                    | Calculation               | Result         |
| --------------------------------------- | ------------------------- | -------------- |
| Model, one search                       | 1,500 × $1/M + 300 × $5/M | $0.003         |
| Model, one day                          | 20,000 × $0.003           | $60            |
| Commute source for all 200 results      | 200 × $0.005              | $1.00 a search |
| Commute source for the best 20          | 20 × $0.005               | $0.10 a search |
| Best 20, one day, with 60% from a cache | 20,000 × $0.10 × 40%      | $800           |

The model is not the expensive part. The paid data is. A candidate who only talks about tokens misses that. See [Cost and latency](/learn/llm-cost-latency).

Then set three targets, because they drive the design: filters on the screen in less than 3 seconds, first results in less than 1 second after the user confirms, and at most $0.15 for one search.

## How you know that it works

"The code runs" and "the answer is good" are two tests. See [Evaluating AI systems](/learn/llm-evals). For this feature:

- **Before launch:** 200 real requests, each with the filters that an expert selects. Measure each filter: was it found, and was it invented? Include requests with words that the system does not support.
- **In code, on each request:** the schema, the allowed values, and the quoted words.
- **After launch:** how often users change a proposed filter, how often they return to the old filters, and how often they save a result. A filter that users change again and again is a new test case.

A second model as a judge is not the first answer here. The expected filters are exact, so code can compare them. A warning such as "AI can make mistakes" is not a quality plan.

## What you leave out

Say what you do not use, and why. It shows judgment.

- **No RAG.** The data has fields, so a query is better than a search in documents.
- **No council of agents.** Each added agent costs time and money. Add one only when an eval shows a need.
- **No voice in the first version.** Speech becomes text and enters the same flow.
- **No fine-tuned model.** Start with a good prompt and evals.

## Data and law

Where you keep personal data **does** change the architecture. It can decide the cloud region, the model provider, and which fields go into a prompt. Ask early, and write the answer next to the design.

Send the model the request and the catalog. It does not need the results or the user's profile.

The duties under rules such as GDPR and the EU AI Act depend on the use. Name the question and the person who answers it. Do not say that the law demands a design because you like that design.

## Common mistakes

- **Boxes before the flow.** The user story comes after the diagram, or never.
- **The model returns the results.** It invents some, and it costs more.
- **Vague words that nobody names.** The design treats "near" as a solved problem.
- **A list of technologies.** "A queue, or Pub/Sub, or a WebSocket." Select one, and say what it costs.
- **"The user must check it" as the only control.** The user needs the evidence to check it.
- **No numbers.** With no cost and no latency target, no choice has a reason.
- **You wait for questions.** In a session that you lead, propose, decide, and then ask for agreement.

## In a kata

1. **Set the scope.** Write the flow and the failure. List the vague words.
2. **Select characteristics.** Relevance, cost for each search, and time to the first result.
3. **Draw.** Show the model call as a small part, with the validator next to it.
4. **State trade-offs.** Visible filters are slower to use than a direct answer, and the user can trust them.

Practice with the [Prospecting Agent kata](/kata/prospecting-agent). It is the same kind of problem in a different domain.

## In an interview

A plan for 45 minutes:

| Minutes  | Do this                                                           |
| -------- | ----------------------------------------------------------------- |
| 0 to 8   | Ask, write the user flow, name the vague words, and get agreement |
| 8 to 12  | Three targets and the cost of one search                          |
| 12 to 22 | The diagram: interpreter, search, sources                         |
| 22 to 38 | Two deep dives: wrong interpretations, and slow or costly sources |
| 38 to 45 | What fails first, how you see it, and what you left out           |

## Interview questions

**"Users search with filters. Let them use plain words instead. How do you design it?"**

- Start with the user flow, with one failure, and get agreement.
- The model proposes filters from a catalog. Code validates them and searches. The user confirms.
- Show the interpretation as filters that the user can change.
- Keep the old filter search as the fallback.

**"What do you do when the user asks for something that you have no data for?"**

- Give the model an explicit field for unsupported terms, so it does not force a wrong filter.
- Tell the user, and offer the nearest filter.
- Count these terms. The common ones tell you which data to add next.

**"The user writes 'fast-growing company'. What does the system do?"**

- Name it as a vague term and give it a default, such as 30% more staff in a year.
- Show the default as an assumption that the user can change.
- Ask a question only when a wrong guess changes the results a lot.

**"How do you make sure that the results are relevant, and not only that the code works?"**

- A set of real requests with expert filters, and a score for each filter.
- Code checks on each request: schema, allowed values, and quoted words.
- After launch: filter changes, returns to the old search, and saved results.

**"Why not let an agent search on its own?"**

- The steps are known, so a workflow is cheaper, faster, and easier to test.
- An agent can call paid sources many times. A fixed plan has a known cost.
- Use an agent only for the part where the next step depends on the last result, with a budget.

**"An AI search costs $0.003 for the model and $0.005 for paid data on each of 200 results. A teammate wants a cheaper model. What do you say?"**

- The paid data costs $1.00 for each search, so a cheaper model saves almost nothing.
- Use two stages: your own index finds the list, and the paid source adds facts to the best 20 only.
- That cuts the paid data to $0.10 a search, and a cache for 60% of requests cuts it to $0.04.
- The cost is that results below the best 20 have no paid facts, so the first sort matters.

**"A model turns plain words into search filters. It proposes a filter that the user did not ask for. How do you catch it?"**

- Make the model quote the words behind each filter, and check in code that the words are in the request.
- Validate each field and value against the catalog, repair once on an error, then open the normal filters.
- Show the filters, so the user can remove a wrong one with no second model call.
- Count invented filters on real requests with expert answers.
- The limit: a quote proves the source of a filter, not that the meaning is correct.

**"Your AI search shows its interpretation as filters before the results. Product wants a chat that gives results at once. What do you recommend?"**

- Recommend visible filters, because a chat with no explanation hides its mistakes.
- The user finds a wrong filter in one second, and fixes it without a second model call.
- Only the user knows what a term such as "not too expensive" means.
- The cost: visible filters are slower to use than a direct answer, but the user can trust them.

**"You build an AI search for apartments. Why not send the model all the listings and let it choose the best ones for the user?"**

- The model can invent a listing. An index is fast and cheap, and it does not invent.
- The order must be the same for the same input, so code sorts.
- Permissions belong in code, never in a prompt.
- With interpretation only, one search needs one model call, so you can test it and estimate its cost.
- The limit: the model can still choose a wrong filter, so test that part.

**"Your AI search sends requests to an external model provider. Some of the data is personal. How does that change your design?"**

- Ask early where personal data is kept, because the answer can decide the cloud region, the provider, and the fields in a prompt.
- Send the model only the request and the catalog. It does not need the results or the user's profile.
- Legal duties depend on the use, so name the open question and the person who answers it.
- Do not say that the law demands a design because you like that design.

## Go deeper

- **AI Engineering**, Chip Huyen, the parts on prompt engineering, evaluation, and AI engineering architecture. It adds how a simple design grows one part at a time.
- **Building effective agents**, Anthropic, the parts on when to use agents and on workflows. It adds names for the simple patterns.
- **Inspired**, Marty Cagan, the part on product discovery. It adds the product half of the question.

## Further reading

- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), by Anthropic
- [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), by Anthropic
- [LLM-based Semantic Search for Conversational Queries in E-commerce](https://arxiv.org/abs/2601.16492), a paper on filters from plain words
- "Automating traditional search with LLMs", on the Elastic Search Labs blog
