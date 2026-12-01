## Four different problems

When an interviewer says "the provider is slow" or "we hit rate limits", many candidates answer "a queue". A queue solves one of four problems. Name the problem first.

| Problem        | The question                                       | What helps                                            |
| -------------- | -------------------------------------------------- | ----------------------------------------------------- |
| **Slow**       | One call takes 20 seconds. What does the user see? | Parallel calls, timeouts, streaming, partial results  |
| **Limited**    | The provider allows only so many calls a minute    | A shared limiter, priorities, fewer and smaller calls |
| **Expensive**  | Each call costs money. What stops a loop?          | A budget for each run, a cache, cheap sources first   |
| **Unreliable** | The call fails, or the process stops               | Retries with limits, saved job state, dead letters    |

This page uses **Nest**, the apartment search from [Design an AI feature](/learn/ai-system-design). It calls a model provider and three paid data sources.

## Slow is not the same as async

A call to another system is not async because it is slow or external. **Synchronous** means that the caller waits for the answer. **Asynchronous** means that the caller continues, and the answer comes later. See [Sync and async](/learn/sync-async). A slow call can be either one. You choose, and the reason is what the user needs:

| The user needs the answer | Work time           | Choose                                                 |
| ------------------------- | ------------------- | ------------------------------------------------------ |
| Now                       | Less than 3 seconds | A normal request                                       |
| Now                       | 3 to 30 seconds     | One request with a streamed answer and partial results |
| Later                     | Minutes             | A job: return an ID at once, work from a queue, notify |
| Nobody waits              | Hours               | A batch at night, at a lower price                     |

The times are rules of thumb. Set your own.

To send progress to a browser, start with **server-sent events**: one direction, over normal HTTP. Use a **WebSocket** only when the client also sends often, such as in a voice call. Use **polling** for jobs of minutes. It is simple, and it survives a lost connection.

## A gateway and a queue are different

| Part                | What it does                                                             | What it does not do                       |
| ------------------- | ------------------------------------------------------------------------ | ----------------------------------------- |
| **Gateway**         | One place for keys, adapters, limits, caches, timeouts, and cost records | It does not make a slow provider faster   |
| **Queue**           | Holds work that can wait, and makes a burst flat                         | It does not add capacity                  |
| **Cache**           | Removes repeated calls                                                   | It does not help with new requests        |
| **Circuit breaker** | Stops calls to a provider that fails                                     | It does not give the user an answer alone |

Nest uses a gateway for each call to a source, because each one needs the same keys, limits, and records. It uses a queue only for saved searches that run each week. A user who waits for a page does not go into a queue.

A queue that only grows is a failure with a delay. If work arrives faster than it leaves for a long time, the wait has no end.

## Rate limits are a capacity problem

A provider usually limits requests each minute and tokens each minute. Providers count in different ways, so read the rules of yours.

Assume that Nest has a limit of 120,000 tokens each minute, and that one search uses 1,800 tokens.

1. Capacity: 120,000 ÷ 1,800 = about 67 searches each minute.
2. Normal peak: 20,000 searches a day, 10% in the busiest hour, so 2,000 ÷ 60 = about 33 each minute. It fits.
3. Burst: 3 times the peak is 100 each minute. It does not fit.
4. With only a queue, a burst of 5 minutes leaves (100 − 67) × 5 = about 165 searches. The last user waits about 2.5 minutes.

The target is 3 seconds, so a queue alone is the wrong answer. Now reduce the demand:

- **Fewer tokens.** With 1,200 tokens for each search, the limit allows 100 each minute. The burst fits exactly, with no margin.
- **Fewer calls.** Save the interpretation of equal requests. A changed filter needs no model call.
- **Priorities.** Users come first. The weekly saved searches use only the capacity that is left.
- **More capacity.** A higher limit from the provider, or a second model that has its own limit and its [own eval results](/learn/llm-systems#model-routing).
- **A limit for each customer.** One large customer cannot use the capacity of all the others.
- **A plan for too much.** Above the limit, open the old filters at once. See [Degrade, do not fail](/learn/resilience#degrade-do-not-fail).

### Why backoff is not enough

Backoff with jitter is correct for a short error. It is wrong as the only answer to a full limit. It adds no capacity, and each retry is one more request. If each of 100 searches tries three times, the provider sees up to 300 requests.

So control the rate **before** the call. All instances share one [token bucket](/learn/rate-limiter#deep-dives), in a store such as Redis. Each call takes its estimated tokens first, and corrects the number after the answer. Respect the retry header, set a [retry budget](/learn/resilience#rules-for-retries), and alert when the use is above 80%.

One SDK or one cloud service for many models makes the code simple. It does not remove the limits behind it.

## Budgets for each run

An agent in a loop can call a paid source 50 times. **Permissions** say which tools it can call. A **budget** says how much. You need both.

Put the budget in code, around the tool calls:

```ts
type RunBudget = { maxCalls: number; maxCostUsd: number; deadlineMs: number };
```

Before each call, code checks three things: the calls, the money, and the time. If one is used up, the run stops and returns what it has. It also says what is missing. The model cannot change these numbers.

Other controls, from cheap to expensive:

1. **Order the sources by price.** Use your own index first. Use a paid source only for the results that stay.
2. **Cache by fact.** The distance to a school changes slowly. Keep it for a month.
3. **Remove duplicates.** Two calls with the same arguments in one run become one.
4. **Ask before a large cost.** "Complete data for 5,000 results costs about $25. Continue?"
5. **Limit each customer by day.** One error in a loop cannot spend the month.

A fixed plan of steps is the strongest control, because the cost is known before the run. See [Workflow or agent](/learn/ai-agents#workflow-or-agent).

## Jobs that survive a restart

Long work must survive a process that stops. Save the state of the job, not only the message:

```diagram
{
  "nodes": [
    { "id": "api", "label": "API\n(returns a job ID)", "shape": "box", "col": 0, "row": 0 },
    { "id": "state", "label": "Job state", "shape": "store", "col": 1, "row": 1.1 },
    { "id": "queue", "label": "Queue", "shape": "pipe", "col": 1, "row": 0 },
    { "id": "worker", "label": "Worker\n(saves each step)", "shape": "module", "col": 2, "row": 0 },
    { "id": "gateway", "label": "Gateway\n(limits, budget)", "shape": "box", "col": 3, "row": 0 },
    { "id": "dead", "label": "Dead letters", "shape": "pipe", "col": 2, "row": 1.1 }
  ],
  "edges": [
    { "from": "api", "to": "queue", "label": "job" },
    { "from": "api", "to": "state", "label": "created" },
    { "from": "queue", "to": "worker", "label": "takes", "async": true },
    { "from": "worker", "to": "state", "label": "step done" },
    { "from": "worker", "to": "gateway", "label": "calls" },
    { "from": "worker", "to": "dead", "label": "failed too often", "async": true }
  ]
}
```

- **Restart:** a new worker reads the job state and continues after the last saved step. Each step is idempotent, so a repeat is safe.
- **Dead letters:** a message that fails again and again goes to a separate queue, where a person can look at it. A dead letter queue is for messages that cannot succeed. It is not what makes a restart work.
- **Lost connection:** the browser asks for the job ID again and gets the saved state.

## What to measure

- Use of the provider limit, in percent, for each model.
- Wait before the call, and time of the call, at p50 and p95.
- Cost of each search and of each customer.
- Runs that stopped on a budget, and the limit that stopped them.
- Age of the oldest message in the queue, and the number of dead letters.

## Common mistakes

- **"Async because it is external."** Say who waits and for how long.
- **Queue or gateway, as if they were options for one problem.** They solve different problems.
- **Backoff as the plan for rate limits.** It adds no capacity.
- **Permissions as a cost control.** An allowed tool in a loop still spends money.
- **The budget in the prompt.** "Use at most five calls" is a wish. Count in code.
- **Users and batch work in one line.** The weekly job makes each user wait.
- **A fallback model that nobody tested.** It fails on the worst day.

## In a kata

Write a line of numbers next to each external call: time, limit, and price. Then mark who waits. Put the limiter and the budget in the diagram as parts with names. In the [Prospecting Agent kata](/kata/prospecting-agent), say what one search costs at most, and what the user sees when that limit is reached.

## In an interview

Start with: "Is the problem slow, limited, expensive, or unreliable?" Then answer that one, with a number. Finish with what the user sees. An interviewer hears the difference between "I use a queue" and "Users cannot wait two minutes, so I use a queue only for saved searches".

## Interview questions

**"Your model provider returns rate limit errors at peak. What do you do?"**

- Calculate the capacity from the limit and the tokens of one request.
- Control the rate before the call with a shared limiter, and put users before batch work.
- Reduce the demand: fewer tokens, fewer calls, a cache.
- Add capacity: a higher limit, or a tested second model. Degrade to the old path above the limit.
- Use backoff with jitter and a retry budget, and say that it adds no capacity.

**"How do you make sure that an agent does not spend too much on paid sources?"**

- A budget in code for each run: calls, money, and time.
- Cheap sources first, paid sources only for the best results, and a cache.
- A limit for each customer each day, and a question before a large cost.
- A fixed plan of steps where possible, because its cost is known.

**"The data providers are slow. How does the page stay fast?"**

- Send results from your own index first, then add facts as they arrive.
- Call the sources in parallel, each with a timeout.
- Show what is missing, and do not block on the slowest source.

**"When do you use a queue, and when a gateway?"**

- A gateway is one place for keys, limits, caches, and records of calls.
- A queue holds work that can wait, and makes a burst flat.
- Neither one adds capacity. Many designs need both, for different work.

**"What happens when the server restarts in the middle of a long run?"**

- The job state is saved after each step, so a new worker continues.
- Each step is idempotent, so a repeat does no harm.
- The client reads the state with the job ID.
- Messages that fail again and again go to a dead letter queue.

**"Your AI search can do 67 searches a minute. A burst brings 100 a minute for five minutes. Users expect an answer in 3 seconds. A teammate adds a queue. What happens?"**

- The burst leaves (100 − 67) × 5 = about 165 searches, so the last user waits about 2.5 minutes.
- A queue makes a burst flat, but it adds no capacity.
- Use fewer tokens for each search to raise the rate, and keep a margin.
- Above the limit, open the normal search at once, so users get a simpler search and not a long wait.
- Keep the queue for work that can wait, such as weekly jobs, and give users priority.

**"A user waits for a model call of 10 seconds. A teammate wants a background job, because the call is slow and external. What do you choose?"**

- Slow or external does not mean asynchronous. The question is who waits, and for how long.
- The user needs the answer now, so use one request with a streamed answer and partial results.
- Use a job with an ID and a notification when the work takes minutes and the user needs the answer later.
- Use a batch at night when nobody waits, because the price is lower.
- The limit: the times are rules of thumb, so set your own.

**"A teammate wants a WebSocket for each AI feature that shows progress in the browser. When do you agree, and what do you use in the other cases?"**

- Agree only when the client also sends often, such as in a voice call.
- Start with server-sent events for progress: one direction, over normal HTTP.
- Use polling for jobs of minutes, because it is simple and survives a lost connection.
- An open connection can be lost, so save the job state, and let the browser ask again with the job ID.

**"How do you notice that your AI feature is close to its provider limit before users complain?"**

- Track the use of the limit in percent for each model, and alert above 80%.
- Separate the wait before the call from the time of the call, at p50 and p95.
- Watch the age of the oldest message, because a queue that only grows is a failure with a delay.
- Track use for each customer, because one large customer can use the capacity of all the others.
- An alert adds no capacity, so prepare the plan for too much traffic first.

**"An AI agent reaches its cost limit in the middle of a research task. What does the user get?"**

- The run stops and returns what it has, and it says what is missing.
- Code checks calls, money, and time before each call. The model cannot change these limits.
- Record the runs that stop and the limit that stopped them.
- The cost is a partial answer. A fixed plan of steps has a known cost before the run.

## Go deeper

- **Release It!**, Michael Nygard, the parts on stability patterns. It adds timeouts, circuit breakers, and bulkheads.
- **Site Reliability Engineering**, Betsy Beyer and others, the chapters on handling overload and cascading failures. It adds criticality, and why retries make overload worse.
- **AI Engineering**, Chip Huyen, the parts on inference optimization and on architecture. It adds gateways, caches, and how a provider serves requests.

## Further reading

- [Handling Overload](https://sre.google/sre-book/handling-overload/), in the Google SRE book
- [Exponential Backoff And Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), on the AWS Architecture Blog
- [Rate limits](https://platform.claude.com/docs/en/api/rate-limits), in the Claude documentation
