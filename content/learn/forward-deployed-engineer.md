## The job in one sentence

A **forward deployed engineer** (FDE) is a software engineer who works inside a customer's problem until a system solves it in daily use, and then brings the lessons back to the product.

Both halves count. With no delivery, the role is advice. With nothing that returns to the product, the role is a custom software shop.

The role started at Palantir in the early 2010s, where it was called "Delta". AI companies now use it because a strong model is not enough. The value depends on the customer's data, rules, and habits, and somebody must go there. Anthropic uses "Frontier Deployed Engineer" for the same initials. Read [AI roles](/learn/ai-roles) for how it compares with other titles.

## What an FDE owns

| Owns                                                  | Does not own                                       |
| ----------------------------------------------------- | -------------------------------------------------- |
| The problem, after discovery with the customer        | The sales number                                   |
| A working system in the customer's environment        | Each wish of the customer                          |
| The trust of the users and of the security team       | The customer's decision process                    |
| The proof that it works, with the customer's own data | Support for ever. Handover is part of the job      |
| The report of what the product is missing             | The product roadmap. The FDE gives evidence for it |

Companies differ in the time with customers. Published examples go from about 20% to 50%. Ask for the number, and for the travel.

## An engagement from start to end

```diagram
{
  "nodes": [
    { "id": "discover", "label": "Discover\n(watch the work)", "shape": "person", "col": 0, "row": 0 },
    { "id": "scope", "label": "Scope\n(one use case, one number)", "shape": "module", "col": 1, "row": 0 },
    { "id": "prove", "label": "Prove\n(real data, small)", "shape": "module", "col": 2, "row": 0 },
    { "id": "secure", "label": "Security and\nlegal review", "shape": "box", "col": 2, "row": 1.1 },
    { "id": "deploy", "label": "Deploy\n(real users)", "shape": "box", "col": 3, "row": 0 },
    { "id": "hand", "label": "Hand over", "shape": "person", "col": 4, "row": 0 },
    { "id": "product", "label": "Product team", "shape": "external", "col": 4, "row": 1.1 }
  ],
  "edges": [
    { "from": "discover", "to": "scope", "label": "problem" },
    { "from": "scope", "to": "prove", "label": "target" },
    { "from": "scope", "to": "secure", "label": "early" },
    { "from": "secure", "to": "deploy", "label": "approval" },
    { "from": "prove", "to": "deploy", "label": "evidence" },
    { "from": "deploy", "to": "hand", "label": "in use" },
    { "from": "deploy", "to": "product", "label": "gaps", "async": true }
  ]
}
```

This page uses one example. **Harbor** is an insurance company. It says: "We want an AI agent for claims."

### Discover

"We want an agent" is a solution. Find the problem. Sit next to three people who process claims, and watch. Ask:

- Show me the last claim that took too long. What did you wait for?
- Which step do you do by hand, and how many times each day?
- What occurs when you make a mistake?
- Who must agree before anything changes here?

At Harbor, the decision on a claim is fast. People lose 25 minutes on each claim to find missing documents. The agent that they asked for was for the decision.

### Scope

Write one page, and agree on it with the person who pays:

| Part         | Harbor                                                               |
| ------------ | -------------------------------------------------------------------- |
| User         | 12 people in the car claims team                                     |
| Problem      | 25 minutes for each claim to find missing documents                  |
| First result | A list of missing documents for each new claim, with a draft message |
| Number       | From 25 to 10 minutes, in six weeks                                  |
| Out of scope | The decision on the claim, and other types of claim                  |
| Stop signal  | Less than 90% of the missing documents found on 200 old claims       |

A stop signal is unusual, and it builds trust. It says when both sides agree to stop or change.

### Prove

Use real data from the first week, even if it is small. A demo with clean data proves nothing. Harbor promised "all documents as PDF". The real data has photos, scans, and emails. You want to learn that in week one.

Build a test set with the customer's experts. They own the labels. See [Evaluating AI systems](/learn/llm-evals#the-golden-set).

### Pass the security review

Start it in the first week, because it is often the longest part. Bring these before they ask:

- A data flow: which data goes where, in which region, and for how long.
- Each permission, with its reason. Ask for the smallest.
- What the model sees, and what it never sees.
- What the agent can do with no person, and what needs approval. See [People in the loop](/learn/ai-agents#people-in-the-loop).
- The log of each action, and how to turn the system off.

Treat the security team as a user with a need, not as a wall. See [Security](/learn/security).

### Deploy

Start with two friendly users, then the team. Put the system in the tool that they use now. A new screen is a new habit, and habits are slow. Measure use each day. A system that works and that nobody opens is not deployed.

### Hand over

The customer's team must run it without you. Name the owner on day one, not in the last week. Leave a runbook, the test set, the alerts, and a session where they fix a failure while you watch.

## Custom work or product

Each customer asks for something special. Too much yes makes a hundred products. Too much no loses the customer. Ask three questions:

1. Do other customers have this problem? Ask for three names.
2. Can a setting or an extension point solve it, with no fork?
3. Who maintains it in a year?

| Answer                            | Do this                                           |
| --------------------------------- | ------------------------------------------------- |
| Many customers need it            | Build it in the product, with the product team    |
| One customer, and it can be apart | Build it in the customer's code, outside the core |
| One customer, inside the core     | Say no, or ask for a decision at a higher level   |

Use [bounded contexts](/learn/bounded-contexts) and ports, so special code stays at the edge. Send the product team one page each month: what you built twice, what you could not build, and the cost.

## Say the hard things

The difficult part is often a conversation.

| Situation                           | Weak                   | Strong                                                                                            |
| ----------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------- |
| They want the agent to decide alone | "That is not possible" | "Today it agrees with your experts on 91% of cases. Here are the 9%. Which of them can go wrong?" |
| The data is late                    | Wait in silence        | "Each week of delay moves the date by a week. Here is what I can do without it"                   |
| A new wish in week four             | "Sure"                 | "Yes, if we move the reports to phase two. Which one is more important?"                          |
| You were wrong                      | Explain the technology | "I was wrong about the scans. The effect is three days. This is the new plan"                     |

## When the model does not fit

FDEs are expensive. First Round Review describes the role as a costly bet, for large customers with hard problems that a standard product cannot solve. It fits badly when:

- Customers are small and similar. A better setup flow costs less.
- The company wants someone to close deals. That is a sales engineer.
- The work is the same each time. Make it a product feature.

As a candidate, ask: "What did the last FDE build that is now in the product?" No answer means a services team with a new title.

## Common mistakes

- **You build what they asked for.** The request is a solution. The problem is under it.
- **A demo with clean data.** It wins the meeting and loses the project.
- **The security review at the end.** The system is ready, and it waits for two months.
- **You are the product.** It works only while you are there.
- **Yes to each wish.** The scope grows, and the first result never arrives.
- **Nothing returns.** The product team learns of the problem from the third FDE.

## In a kata

Add a customer to any kata: one company, bad data, a strict security team, and six weeks. Write the one-page scope before the diagram. In the [Prospecting Agent kata](/kata/prospecting-agent), use a customer whose own sales data must not leave its country.

## In an interview

Expect four kinds of conversation. Companies combine them in different ways:

| Kind                  | What they look for                                        |
| --------------------- | --------------------------------------------------------- |
| A vague business case | You find the problem, split it, and select the first step |
| A build exercise      | You produce working software fast, with good judgment     |
| A customer role-play  | You ask, listen, and say no without losing trust          |
| Your past work        | One problem that you owned from confusion to daily use    |

For the vague case, use this order: who has the problem, what they do now, what it costs, what data exists, the smallest useful result, how to prove it, and what can stop it. Do not name a technology before the fourth answer. Lead the session, and say your plan first.

## Study plan

| Week | Do this                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------------------- |
| 1    | [AI roles](/learn/ai-roles), this page, and [Product thinking](/learn/product-thinking)                         |
| 2    | [Design an AI feature](/learn/ai-system-design), and the [Prospecting Agent kata](/kata/prospecting-agent)      |
| 3    | [Evaluating AI systems](/learn/llm-evals), [Security](/learn/security), and a test set for one of your projects |
| 4    | Three stories in the [story bank](/learn/behavioral-interviews#build-a-story-bank), and two spoken cases        |

### Courses and programs

- **Claude Academy** has free public courses. For this role: "Building with the Claude API", "Tool use with the Messages API", "Introduction to Model Context Protocol", "Introduction to evals", and "Deploying Claude Enterprise with confidence".
- **Claude Frontier Academy** has the Frontier Deployed Engineer Residency: an in-person intensive with a simulated deployment, then 12 weeks on a real use case at your own organization, then a final assessment. Organizations nominate the participants.
- **Claude certifications** (Associate, Developer, and two Architect levels) are exams for members of the Claude Partner Network.

The steps of the Residency are a useful model for your own practice: use case, security review, handover, and then a new scenario.

## Interview questions

**"A large customer says: 'We want an AI agent.' What do you do in the first two weeks?"**

- Watch the users work, and find the problem under the request.
- Agree on one page: user, problem, first result, number, out of scope, stop signal.
- Get real data in the first week, and start the security review.
- Show a small result on real data, with a test set from the customer's experts.

**"The customer wants a feature that only they need. What do you do?"**

- Find the need, and ask if other customers have it.
- Prefer a setting or an extension point. Keep special code outside the core.
- If it must be in the core, take it to the product team with the cost and the evidence.
- Tell the customer the decision and the reason.

**"The demo was a success, but six months later nobody uses the system. Why?"**

- The demo used clean data, and the real data is different.
- The system is outside the users' normal tool.
- Nobody on the customer's side owns it, or security stopped it.
- Nobody measured use. Find the first step where people leave.

**"How is an FDE different from a consultant or a solutions architect?"**

- An FDE writes and runs production code in the customer's environment.
- The FDE stays until the system is in daily use.
- The lessons return to the product, so the next customer is faster.

**"Tell me about a time when you said no to a customer."**

- The request, and why it was wrong for them or for the product.
- The evidence and the option that you offered.
- The result, and the state of the relationship after it.

**"Your agent is correct on 91% of cases. The customer wants it to act alone. What do you say?"**

- Show the 9%, sorted by the harm of each error.
- Let it act alone on the safe types, and ask for approval on the others.
- Agree on the score and the period that allow the next step.

**"Your AI system for a large customer is ready, but its security review takes two more months. What do you do differently next time?"**

- Start the review in the first week, because it is often the longest part.
- Bring a data flow before they ask: which data goes where, in which region, and for how long.
- Ask for the smallest permissions, with a reason for each, and say what needs approval from a person.
- Show the log of each action and how to turn the system off.
- Treat the security team as a user with a need, not as a wall.

**"Before you build, you and the customer write down a result that stops the project. Why, and how do you choose that result?"**

- It says when both sides agree to stop or change, and it builds trust.
- Choose a number on the customer's own data, such as less than 90% of missing documents found on 200 old claims.
- Agree on it with the person who pays, on the same page as the target and the scope.
- It depends on a test set with labels from the customer's experts, so start with real data in the first week.

**"You leave a customer in six weeks. How do you make sure that their team can run the system without you?"**

- Name the owner on the customer's side on day one, not in the last week.
- Leave a runbook, the test set, and the alerts.
- Run a session where their team fixes a failure while you watch.
- Support for ever is not your job, and a system with no owner can go unused after you leave.

**"Your company has 300 small customers with similar needs. The CEO wants a team of forward deployed engineers. What do you recommend?"**

- Recommend a better setup flow, because it costs less for small and similar customers.
- Forward deployed engineers are expensive. They fit large customers with hard problems that a standard product cannot solve.
- If the work is the same each time, make it a product feature.
- If the goal is to close deals, the company wants a sales engineer.
- Change the recommendation for a large customer with a hard problem, if the lessons can return to the product.

**"In week four of a six-week project, the customer asks for a new set of reports. What do you say?"**

- Say yes only with an exchange: "Yes, if we move another part to phase two. Which one is more important?"
- Use the one-page scope that you agreed on with the person who pays, and its list of what is out of scope.
- A yes to each wish makes the scope grow, and the first result never arrives.
- Too much no loses the customer, so let the customer choose between the two parts.

## Go deeper

- **The Forward Deployed Engineer**, Paden Gayle, O'Reilly. It adds a full treatment of the role: discovery and scoping, agents, governed data, security reviews, and delivery.
- **The Forward Deployed Engineer (FDE)**, an O'Reilly live event by Paden Gayle. It gives a one-hour view of the role and a map from your past work to it.
- **AI Engineering**, Chip Huyen, the parts on evaluation and architecture. It adds the technical base for AI engagements.
- **The Software Architect Elevator**, Gregor Hohpe, the parts on communication. It adds how to connect engineers with decision makers.

## Further reading

- [What are Forward Deployed Engineers, and why are they so in demand?](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers), by Gergely Orosz
- [So You Want to Hire a Forward Deployed Engineer](https://review.firstround.com/so-you-want-to-hire-a-forward-deployed-engineer/), in First Round Review
- [The Forward Deployed Engineer](https://www.oreilly.com/library/view/the-forward-deployed/0642572416485/), the book page at O'Reilly
- [Claude Frontier Academy](https://www.anthropic.com/news/claude-frontier-academy), the announcement by Anthropic
- [Claude Academy courses](https://academy.claude.com/courses), by Anthropic
