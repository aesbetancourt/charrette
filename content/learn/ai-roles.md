## Why the titles changed

With AI tools, writing code is faster and cheaper. The hard parts are still hard: what to build, for whom, and how to know that it works. Companies now use titles that point to those parts. The titles are new, and companies use them in different ways. Read the job text, not the title.

Three titles are common:

- An **AI engineer** makes the AI part of a product work, and proves it.
- A **product engineer** owns a user problem from the idea to the result.
- A **forward deployed engineer** (FDE) builds with one customer, inside the customer's world, until the system is in real use.

This page compares them. [The forward deployed engineer](/learn/forward-deployed-engineer) covers the last one in depth.

## The three side by side

| Question                 | AI engineer                            | Product engineer                  | Forward deployed engineer                  |
| ------------------------ | -------------------------------------- | --------------------------------- | ------------------------------------------ |
| Who is the user?         | Users of the AI feature                | All users of the product          | One customer at a time                     |
| What is unclear?         | What the model can do with quality     | What users need                   | The customer's problem, data, and politics |
| Main work                | Prompts, retrieval, tools, evals, cost | Discovery, design, build, measure | Discovery, integration, delivery, handover |
| Proof of success         | Eval scores and production quality     | A product metric moves            | The customer uses it in daily work         |
| Main risk                | A demo that fails on real data         | A good feature that nobody needs  | Custom work that never becomes product     |
| Distance to the customer | Medium                                 | Short                             | None                                       |
| Must be strong at        | Measurement and failure modes          | Judgment on what to leave out     | Communication under pressure               |

The base is the same for all three: you can build and run production software alone. None of them is a way to avoid code.

Some other titles are near:

- A **full stack engineer** names the skills, not the goal. A job with this title can be any of the three.
- A **solutions architect** designs and advises. In many companies, this person writes little production code.
- A **sales engineer** helps to win a deal. The work often stops when the customer signs.
- A **machine learning engineer** trains and serves models. An AI engineer usually starts with a model that exists.

## One request, three answers

A sales company says: "Our people lose time on meeting notes. We want AI for it."

- The **AI engineer** asks: "Which facts must be correct, and how do we measure it?" The result is a test set, a pipeline, and a score.
- The **product engineer** asks: "What do people do with the notes after the meeting?" The result can be a shorter flow: no notes at all, only the next task.
- The **forward deployed engineer** asks: "Can I sit with your team on Tuesday?" The result runs in the customer's own system, with the approval of its security team.

Each answer is good. Know which one the company pays for.

## Which one fits you

| You like                                                   | Look at                    |
| ---------------------------------------------------------- | -------------------------- |
| Experiments, measurement, and strange failures             | AI engineer                |
| Users, design, and the choice of what not to build         | Product engineer           |
| New people, unclear problems, travel, and a short deadline | Forward deployed engineer  |
| Deep technical systems with few meetings                   | Platform or infrastructure |

Also ask what you do not want. An FDE with no patience for politics suffers. A product engineer with no interest in users builds tickets.

## Move between them

Your past work can show each role. Tell it from a different side. Take one project: agents that check supplier invoices for a finance team.

- **AI engineer:** how you found wrong answers, the test set, and what the score changed.
- **Product engineer:** how you found that checking time was the problem, what you left out, and the time that users saved.
- **FDE:** one customer, the first meeting, the data that was not as promised, the security review, and the day they used it without you.

If you have only the first version of the story, you know which experience to look for next. Write the three versions in the [story bank](/learn/behavioral-interviews#build-a-story-bank).

## How to read a job text

| The text says                                  | It probably means                       |
| ---------------------------------------------- | --------------------------------------- |
| "Evals", "retrieval", "prompt", "agents"       | AI engineer                             |
| "Own the outcome", "talk to users", "taste"    | Product engineer                        |
| "On site", "embedded with customers", "travel" | Forward deployed engineer               |
| "Pre-sales", "demos", "quota"                  | Sales engineer, whatever the title      |
| "Implementation", "tickets", "post-sales"      | Support or services, whatever the title |

Ask in the first call: "Who decides what I build? Who uses it? What do I show after six months?" The three answers tell you the role.

## Common mistakes

- **The title as the job.** Two companies use the same title for different work.
- **One story for each interview.** The same project needs a different center for each role.
- **"I am good with AI tools" as an AI engineer answer.** The role is about quality in production.
- **Product engineer as "engineer plus opinions".** The role needs evidence from users.
- **A design with no user in it.** In a product interview, an answer that skips the user flow skips the question.

## In a kata

Do the same kata three times. First, write the test set and the failure modes. Then, write the user flow and one success metric. Last, write the plan for one customer with bad data and a strict security team. The [Prospecting Agent kata](/kata/prospecting-agent) works well for this.

## In an interview

Find the role before you answer. If the role is product engineer, spend the first ten minutes on the user flow. If it is AI engineer, go early to quality and cost. If it is FDE, ask about the customer, the data, and who must say yes.

## Interview questions

**"What is the difference between an AI engineer, a product engineer, and a forward deployed engineer?"**

- AI engineer: the quality of the AI part, proved with evals.
- Product engineer: a user problem from idea to result, proved with a product metric.
- FDE: one customer's problem until it is in daily use, with lessons that return to the product.
- All three build production software. The difference is what each one is accountable for.

**"This job says full stack, but the work is product engineering. How do you see that?"**

- Full stack names skills. Product engineering names the goal.
- Ask who decides what to build and which result counts.
- Give an example where you changed or removed a feature because of evidence from users.

**"AI writes most of the code now. What is your value?"**

- Choose the correct problem, and cut the scope.
- Know the failure modes, and prove the quality.
- Own the result in production, with the people who use it.

**"Tell me about a time when you changed what was asked."**

- What the person asked for, and the need behind it.
- The evidence that showed the difference.
- What you built instead, and the number that moved.

**"You built agents that check supplier invoices. How does your story change between an AI engineer interview and a product engineer interview?"**

- For an AI engineer role: how you found wrong answers, the test set, and what the score changed.
- For a product engineer role: how you found the problem, what you left out, and the time that users saved.
- Keep the project the same and change the center, because each role is accountable for a different result.
- The limit: if you can tell only one version, you know which experience to look for next.

**"A job has the title forward deployed engineer, but the text talks about demos and quota. How do you find out what the job is?"**

- Demos and quota point to a sales engineer, whatever the title says.
- Ask who decides what you build, who uses it, and what you show after six months.
- A sales engineer often stops when the customer signs. A forward deployed engineer stays until the system is in real use.
- Companies use the same title for different work, so the text is only a first signal.

**"Why do you want to be a forward deployed engineer and not a product engineer?"**

- A forward deployed engineer works with one customer at a time. A product engineer works for all users.
- Say that you like unclear problems, new people, and short deadlines, with a project as proof.
- Name the cost: travel, customer politics, and communication under pressure.
- Name the main risk of the role: custom work that never becomes product.
- Both roles build production software, so do not present the choice as a way to avoid code.

**"In a product engineer interview, you hear: 'Our sales people lose time on meeting notes. We want AI for it.' How do you start, and why?"**

- Start with the user flow, because an answer that skips it skips the question.
- Ask what people do with the notes after the meeting.
- Be ready to leave the notes out: the result can be only the next task.
- Prove the choice with evidence from users and a product metric that moves.
- The test set for correct facts then comes later, but an AI engineer interview puts it first.

## Go deeper

- **AI Engineering**, Chip Huyen, the first chapter. It adds how AI engineering is different from machine learning engineering.
- **Inspired**, Marty Cagan, the parts on product teams and discovery. It adds how strong product teams share the work.
- **The Software Architect Elevator**, Gregor Hohpe, the first part. It adds how to speak with many levels of a company, which an FDE does each week.

## Further reading

- [What are Forward Deployed Engineers, and why are they so in demand?](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers), by Gergely Orosz
- [Claude Academy](https://academy.claude.com/courses), free courses by Anthropic, such as "Building with the Claude API" and "Introduction to evals"
- [Four role-based certifications](https://claude.com/blog/four-role-based-claude-certifications), by Anthropic
