/* AI CHAT (S.A.M.) — the hardcoded fake history.
   QA     = every question with its answer (12 shown, plus the 'who am I' placeholder).
   CHATS  = how those questions are grouped into the 4 conversations shown in the sidebar (3 related questions each, asked one after another).
   raw    = VoidMonk's own words, exactly as written (typos kept on purpose)
   clean  = lightly cleaned version. ONE of them is shown: clean when it exists, otherwise raw (set clean:null to show raw).
   status = final | draft | unreviewed | needs-rewrite | placeholder   (placeholder entries have raw:null and are not shown)
   {{LINK:name}} tokens: names in ASK become buttons that open that project's card in the chat; names in LINKS become external links;
   anything else renders as a plain dashed label. (A "#" href would change the hash and the router would throw the visitor back to the terminal.)
   Salary (Q5) is deliberately NOT here: it is left for the actual interview.
   Later, content/chat.json can feed the typed-question matcher; this history stays hardcoded and separate. */
import {esc} from './render.js';

export const LINKS={};
const ASK={
  projects:'What have you built?',
  'cipher-compass':'Tell me about Cipher Compass',
  'chess-of-chaos':'Tell me about Chess of Chaos',
  'bms-guardian':'Tell me about BMS Guardian'
};
const LINK_LABELS={projects:'projects','cipher-compass':'Cipher Compass','chess-of-chaos':'Chess of Chaos','bms-guardian':'BMS Guardian'};

export const QA = [
  {
    id: "who-am-i",
    title: "Who are you?",
    question: "Who are you?",
    raw: null,
    clean: null,
    status: "placeholder"
  },
  {
    id: "no-degree",
    title: "Why no degree?",
    question: "Why don't you have a degree? Do you quit when things get hard?",
    raw: `Honest answer: no, I didn't quit when things got hard. I quit because I couldn't afford to be in a field which I love. I'll be brutally honest about what happens in the education system, but I'll be humble. Do I hate formal education? No. Does every college give you a great environment to study and flourish? No. They care more about what's on the paper than what they know. Between you and me, if you had a formal education, you will know how most people study vs understand. I can go one up by saying stuff like people's academic dishonesty, and whoever is reading this may have encountered some in their life for sure, but I'm not here to blame. I could have ignored that bad stuff around me and been on the positive side of academics, but I chose to leave. I couldn't afford a university which actually teaches what's needed in life, lets me grow as an individual, and cares more about understanding and innovation than what's on paper. Do I encourage people not to get a degree? No. Education is very important. In the right conditions, one can decide the world's future.

Do I regret not getting a degree? Also no. Sure, if I had or got a degree along with all these projects in my portfolio, I would get a great job in the top IT industry. Without a degree, not only are most industry doors closed for me, it will also be harder for me to prove my knowledge, since assumptions and questioning against someone without a degree will be much more. That degree would have reduced this for me a lot.

Choosing not to continue and get a degree not only made my chances of getting a high-salary job dramatically low, it also made my life personally worse and gives me struggles every single day. I may have miscalculated my weighing of the positives vs negatives of staying in that college, maybe by a bit more than I can imagine. But do I regret it? No. The consequences I face are from my actions, and those actions made me who I am today. Whether it is positive or negative, I have learnt to accept it humbly. So the answer to the question "Do you quit when things get hard?": anything that you consider hard in formal education isn't going to be equal to the decision I made to leave. Every insult and burden I have faced, I face and will face wouldn't be there if I had a degree. That's the only thing people use to hurt me. But again, like I said, I have gone through everything to be like this. It made me who I am. So in short, I chose the hardest choice and am suffering its consequences, which made me.`,
    clean: null,
    status: "final"
  },
  {
    id: "ai-workflow",
    title: "What is your AI-assisted workflow?",
    question: "What is your AI-assisted workflow? Are you a fast learner or a shallow one?",
    raw: `I started building products with the help of AI. AI allowed me to accelerate my learning in a way that I can build while I learn. It also allowed me to build complex work which would have taken 3-4 years for me to learn and do alone. I learnt how to implement AI effectively, more than each language and its complexity, like a traditional developer does. I'm able to understand the question and decide what's best for a particular project, and cross-reference and verify the decisions before letting AI code.`,
    clean: null,
    status: "final"
  },
  {
    id: "why-you-over-degree-ai",
    title: "Why you over a graduate who also uses AI?",
    question: "Why should we hire you over someone with a degree who can also work with AI?",
    raw: `Thats a fair question, I wouldnt claim to be a better person who has a degree or industry experience.

i have taken a different path to developing my skills.I've worked independently on real software projects, taking them from an initial idea through development, testing, deployment and improvements.
I'm aware that I may have gaps in certain areas compared to someone with a formal education or more industry experience, and I'm willing to acknowledge and work on those gaps as i face them.
But I can demonstrate what I've built, explain the decisions I've made, and show you how I approach problems.
I wouldn't ask you to hire me based on my potential alone. I'd rather give you an opportunity to evaluate my actual work and capabilities.
If I can meet the requirements of this role and contribute to your team, I believe that's a good reason to consider me. {{LINK:projects}}`,
    clean: `Fair question. I wouldn't claim I'm a better candidate than someone with a degree or industry experience. I took a different path. I've built real software on my own, from the first idea through development, testing, deployment and updates. I probably have gaps compared to someone with formal education or industry experience, and I'll work on them as I find them. What I can do is show you what I've built, explain the decisions behind it, and show how I approach problems. I wouldn't ask you to hire me on potential alone. Check the work ({{LINK:projects}}), and if it meets what this role needs, that's a good reason to consider me.`,
    status: "draft"
  },
  {
    id: "why-not-ai-agents",
    title: "Why you and not AI agents?",
    question: "Why hire you and not just use AI agents?",
    raw: `Because over 1 and half year with regular use of AI across different parts of my work, i can assure you AI can make mistakes. AI enhances my ability to work on complex and heavy tasks easily with communating better but leaving AI to take key decisions will end up in a bigger mess, i can give you an example, when i was testing with AI penerating audits (rephrase this), one of the findings of AI was password length is too short and it wanted me to change my recommended password length to 512 characters on my cipher compass app since it is the absolute best for protection. No one is gonna type passwords over than 8 characters and maybe the longest will still be under 20 characters, i had to review each of the findings and research about each one and find the best possible solution but also take decisions that is suitable for the product not nessarily always the best. So i had to explain to ai that real world people wont use password that are more than 20 at max.  This is one of the key incidents i can think on top of my head but i encounter them most of the time. Now you can argue AI agents can do the same as well, reviewing stuffs and change decisions yes the obsolutely can, im not gonna deny that either. But running multiple AI agents can cost a lot from my workflow experience, and few articles i read about AI, right Now AI and human working together is far more superior and efficiient than human working alone or fully AI automated. It doesnt mean im saying me with AI cant make mistakes, what i am saying it, it can decrease the time of developement and i can reduce the amount of mistakes or wrong decisions an AI makes meeting in the middle with better of both worlds. I know AI will expand more everyday to a point where i will be no longer relavant but i still think human AI collabaration can still bring new ways to encounter real world problems more effcitively.`,
    clean: `After about a year and a half of using AI every day, I know it makes mistakes. When I had AI audit the security of {{LINK:cipher-compass}}, one finding said my recommended password length was too short and suggested 512 characters as the strongest option. Almost nobody types a password that long, and most won't go past 20. So I reviewed every finding, researched each one, and chose what suits the product, not just what's strongest on paper. AI doesn't make that kind of call well on its own. Could AI agents review and correct each other? Yes, and I won't deny it. But running several agents costs a lot, and from my own workflow and my reading, a human working with AI is faster and more reliable than either alone. I'm not saying I never make mistakes either. The combination cuts development time and catches the AI's wrong decisions. I know AI will keep expanding, maybe to a point where I'm no longer relevant, but I still think human-AI collaboration can find better ways to solve real problems.`,
    status: "draft"
  },

  {
    id: "left-job-3-months",
    title: "Why did you leave your job after 3 months?",
    question: "You worked one job for a few months. Why did you leave? Were you let go?",
    raw: `Yeah, I worked at a job for only 3 months. I was working night shifts, and due to severe lack of sleep, I had to stop working night shifts after that long. No, I wasn't let go. I quit due to health issues.`,
    clean: null,
    status: "unreviewed"
  },
  {
    id: "career-gap",
    title: "What did you do during the gap?",
    question: "Your resume has a gap between the job and your first shipped project. What did you do?",
    raw: `I was learning to develop games with Unity. Beginner's curse and over-excitement led me to start many unfinished games where I tried to build multiple game ideas and got exhausted real quick without completing a single one. But that journey of building something taught me valuable lessons, improved my AI-assisted workflow, and made me who I am now.`,
    clean: null,
    status: "unreviewed"
  },
  {
    id: "unemployed",
    title: "Are you unemployed? Will you leave?",
    question: "Independent Software Developer can read as unemployed. How do you live, and will you leave us when a project takes off?",
    raw: `Honest personal Answer, Yes it can also be called as unemployed if we see all the work in terms of Money, and I live under my great parents roof. as painful it was to say for it was more for them thats why im getting a Job, For Them. I have given them enough pain, its time for me to give them peace which is me getting a job, which answers ur next question will i leave, No. They Think me having a job will give them peace and its finaly time for me to return the shade they provided me despite all people use me to hurt them.`,
    clean: null,
    status: "final"
  },
  {
    id: "customer-service",
    title: "Why is customer service on your resume?",
    question: "Your customer service job was unrelated. Why should we believe you're serious about software?",
    raw: `Yes, it was. I wouldn't have added it, but it shows my communication with US clients. What most indie developers lack is a professional environment with a team, and in a team, communication is important, so I added it. And for the software part, you're more than welcome to check {{LINK:projects}} to see how serious I am about software.`,
    clean: null,
    status: "unreviewed"
  },
  {
    id: "product-ownership",
    title: "Product ownership vs following a roadmap",
    question: "Your summary says strong focus on product ownership. We would be giving you tasks. Will you follow someone else's roadmap and code style?",
    raw: `Absolutely. My focus explains how I make my ideas into fully functioning products across every element of development. That's what I was trying to express in that sentence.`,
    clean: null,
    status: "needs-rewrite"
  },
  {
    id: "unfinished-projects",
    title: "How many projects have you actually finished?",
    question: "You listed six projects in progress. How many have you finished? Are you a finisher or a starter?",
    raw: `I love to write down my ideas and work on them. But finishing a product requires full dedication if you want the project to be well polished. Those 6 WIP are just something at 30 percent, 40 percent, 50 percent completed, and a lot more ideas are just in documents and haven't started yet. Since I took my time to finish and release Cipher Compass, Chess of Chaos and others, those projects stayed in progress. As a solo dev, I don't know how fast or slow I am, but I took my time to present what I finished properly, though without advertisement I couldn't reach the success I was hoping for.`,
    clean: null,
    status: "needs-rewrite"
  },
  {
    id: "fake-ai",
    title: "Why is this a scripted 'AI'?",
    question: "Your portfolio is a scripted chat, not a real AI. Why should I trust anything on it?",
    raw: `Everything in this "fake AI" is written by me, not AI-generated. Every project has links and as many proofs as possible, like a Git link for open-source projects, published links, screenshots, videos, architectures, etc. for you to review: {{LINK:projects}}. You are more than welcome to review.`,
    clean: null,
    status: "final"
  },
  {
    id: "english",
    title: "Is your English professional enough?",
    question: "You list English as professional working. Convince me.",
    raw: `Every chat answer here is my own words, which I wrote down in a notepad. If it's not enough to convince you, I'll prove it to you in the interview. Well, it's what landed me a job where I communicated with US clients in the first place, without a degree.`,
    clean: null,
    status: "unreviewed"
  }
];


export const CHATS=[
  {id:'c-path',    title:'Education and career path',        ids:['no-degree','left-job-3-months','career-gap']},
  {id:'c-ai',      title:'AI workflow and why hire me',      ids:['ai-workflow','why-you-over-degree-ai','why-not-ai-agents']},
  {id:'c-projects',title:'Projects, ownership and trust',    ids:['unfinished-projects','product-ownership','fake-ai']},
  {id:'c-fit',     title:'Commitment and communication',     ids:['unemployed','customer-service','english']}
];

const link=k=>{
  if(ASK[k])return `<button class="sam-link" data-q="${esc(ASK[k])}">${esc(LINK_LABELS[k]||k)}</button>`;
  const url=LINKS[k],label=esc(LINK_LABELS[k]||k);
  return url?`<a class="sam-link" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`
            :`<span class="sam-link sam-link-todo" title="Link coming soon">${label}</span>`;
};
const linkify=t=>t.replace(/\{\{LINK:([a-z-]+)\}\}/g,(m,k)=>link(k));
const paras=t=>t.split(/\n+/).map(p=>p.trim()).filter(Boolean).map(p=>`<p>${linkify(esc(p))}</p>`).join('');

export const buildQA=()=>QA.filter(c=>c.clean||c.raw)
  .map(c=>({id:c.id,title:c.title,question:c.question,html:paras(c.clean||c.raw)}));

export function buildChats(qa){
  const byId=Object.fromEntries(qa.map(q=>[q.id,q]));
  return CHATS.map(c=>({id:c.id,title:c.title,msgs:c.ids.map(i=>byId[i]).filter(Boolean)}));
}

export const SUGGEST_IDS=['no-degree','ai-workflow','why-you-over-degree-ai','why-not-ai-agents'];