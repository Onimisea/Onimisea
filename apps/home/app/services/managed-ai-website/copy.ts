import {
  Calendar,
  ChartNoAxesCombined,
  ClipboardList,
  Mail,
  MessageCircleMore,
  MonitorSmartphone,
  Search,
  Settings,
  Sparkles,
  SquareMenu,
} from "lucide-react"

import { formatUsd, offer } from "@/lib/site"

export const setupPrice = formatUsd(offer.setupPrice)
export const monthlyPrice = formatUsd(offer.monthlyPrice)

export const workflow = [
  {
    icon: MessageCircleMore,
    title: "Give homeowners a reason to stay.",
    description:
      "When people can quickly tell that you do the work they need, they have a reason to stay on your site and take the next step.",
  },
  {
    icon: SquareMenu,
    title: "Spend your time on jobs you actually take.",
    description:
      "Focus on inquiries in the areas you serve and on work your team wants. That means fewer calls spent finding out a job was never a fit.",
  },
  {
    icon: Calendar,
    title: "Win the visit while the customer is ready.",
    description:
      "A homeowner can schedule a visit while they’re choosing who to hire, even if you’re finishing another job or closed for the day.",
  },
  {
    icon: Mail,
    title: "Know what to expect before you arrive.",
    description:
      "Your team knows what the homeowner needs and when they expect you. You can bring the right equipment or follow up with a useful question.",
  },
]

export const included = [
  {
    icon: MonitorSmartphone,
    title: "Make a good first impression.",
    description:
      "Give homeowners a clear picture of the work you do and the areas you cover when they look you up on their phones. We can improve your existing website or build a new one on your domain.",
  },
  {
    icon: Search,
    title: "Help local homeowners find you on Google.",
    description:
      "When someone searches Google for a job you do in a place you serve, give them a clear reason to choose your business and schedule a visit.",
  },
  {
    icon: Sparkles,
    title: "Be discoverable in AI search.",
    description:
      "Give AI search tools clear, accurate facts about your services and service area, so they have a reliable source when someone asks who can help nearby.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Spend your marketing budget with more confidence.",
    description:
      "See which campaigns bring people to your site and where homeowners take the next step. Use that evidence to decide where to put your next marketing dollar and what to improve first.",
  },
  {
    icon: MessageCircleMore,
    title: "Make the most of after-hours interest.",
    description:
      "Let homeowners speak with your website’s voice assistant while you’re with another customer or done for the day. You can finish the job in front of you while people are still deciding who to hire.",
  },
  {
    icon: Calendar,
    title: "Spend less time chasing bookings.",
    description:
      "Fill the times you want to offer and give your team the details they need before a visit. Keep more of your day for paid work.",
  },
  {
    icon: Settings,
    title: "Take website upkeep off your plate.",
    description:
      "When your services, hours, or coverage change, you have someone to keep the site current. Your customers get up-to-date information and your team spends less time correcting it.",
  },
  {
    icon: ClipboardList,
    title: "Know what’s bringing in work.",
    description:
      "See how many people find you, how many inquiries fit your business, and how many visits are booked. We review the results with you each month so you can decide what to improve and where to invest.",
  },
]

export const controls = [
  "You set expectations about pricing, arrival times, and warranties, so homeowners hear what your team can deliver.",
  "You choose the jobs and ZIP codes you serve. Your team can spend its time on requests it can help with.",
  "You decide which urgent requests need your attention and what homeowners should do next.",
  "Your team can step in when a homeowner needs a person. Homeowners choose whether to share their contact details for follow-up.",
]

export const startSteps = [
  {
    title: "Talk through where you’re losing work",
    description:
      "Use Ask Sera to book a 30-minute call with Ahmed. We’ll look at how homeowners find you, which inquiries you want more of, and where people tend to drop off before they book.",
  },
  {
    title: "Know what you’re paying for",
    description:
      "Before you pay, you’ll see what we’ll improve, the date we’ll launch, the applicable fees and what they cover. We’ll agree with you on whether to improve your existing website or build a new one.",
  },
  {
    title: "Tell us what a good job looks like",
    description:
      "In a 30-minute kickoff, tell us which jobs and ZIP codes you cover, which times you want to offer, and which requests need your attention. We’ll use that to agree what a good inquiry looks like for your team.",
  },
  {
    title: "See what your customers will experience",
    description:
      "Before launch, try the experience as a homeowner and check that it sets the right expectations for your team. After launch, we look after the site and review what’s bringing in work with you each month.",
  },
]

export const faq = [
  {
    question: "Who gets the most value from this service?",
    answer:
      "It suits home-service businesses that want more homeowners in their area to find them and schedule visits. If you’re losing inquiries while on jobs or after hours, the service gives those homeowners a way to move forward and lets you spend your time on work your team actually takes.",
  },
  {
    question: "How does a homeowner book a visit?",
    answer:
      "They can speak with your website’s browser-based voice assistant. If you do that job in their area, they can choose an available time. The visit is confirmed once your calendar accepts it, and you get the details.",
  },
  {
    question: "Which booking and CRM systems do you work with?",
    answer:
      "If you already use a booking or CRM system, such as Jobber or Housecall Pro, you keep it, and we can add your existing booking form to your website. If you don’t have a booking system, we can set up Cal.com with you.",
  },
  {
    question: "Can I get these benefits with my current website?",
    answer:
      "Yes. We can optimize the website you already have for Google and AI search and make it easier for homeowners to schedule a visit. We’ll review your site together and agree whether to improve it or build a new one. Either way, search optimization is included.",
  },
  {
    question: "How does this help local homeowners find me?",
    answer:
      "We make it clearer which jobs you do and which areas you serve. That helps homeowners looking on Google or in AI search understand whether you’re a fit, so a local search has a better chance of becoming a visit.",
  },
  {
    question: "How will this help me spend my marketing budget?",
    answer:
      "You’ll see which campaigns bring people to your site and where those visitors take the next step. If a campaign draws interest and few homeowners try to book, you can look at where they drop off before spending more.",
  },
  {
    question: "What am I paying for up front and each month?",
    answer: `The ${setupPrice} one-time fee gets your site ready to attract local homeowners and turn more inquiries into visits. The ${monthlyPrice} monthly fee gives you someone to keep it current, help when issues arise, and review what’s bringing in work. Your written proposal confirms the rates, what each fee covers and any extra charges.`,
  },
  {
    question: "What can you promise about launch and results?",
    answer:
      "You get the agreed launch date in writing before you pay. If we miss it, you get your setup fee back. Search visibility and lead volume vary by business and area. We’ll review your actual inquiries and bookings with you so you can judge the value for yourself.",
  },
  {
    question: "How much of my time will getting started take?",
    answer:
      "Start with a 30-minute discovery call. At the 30-minute kickoff, tell us which jobs you want, where you work, and what customers should expect. We handle the work on the site and give you a chance to try the customer experience before launch.",
  },
  {
    question: "Can this help if I’m already busy?",
    answer:
      "Yes. You can focus on the jobs you want and offer only times that suit your crew. Your team has the details before calling someone back, so you spend less of the day sorting through requests you can’t take.",
  },
  {
    question: "What happens to inquiries after hours?",
    answer:
      "Homeowners who look you up in the evening can see whether you’re a fit and take the next step while the job is still on their mind. Your team can review the requests when it’s back at work.",
  },
  {
    question: "What if my customers prefer to call?",
    answer:
      "Keep the contact options your customers already use. Homeowners who want to call can still reach you directly, and those who prefer to start online can make progress while you’re on another job.",
  },
  {
    question: "Do you answer my phone calls?",
    answer:
      "No. The browser-based voice assistant is for visitors to your website. Homeowners who call still reach you directly. Phone answering can be scoped separately.",
  },
  {
    question: "How can I make sure homeowners get the right expectations?",
    answer:
      "You decide what customers should hear about price, timing, and warranties. Before launch, you can try the questions you hear most often and check that the experience reflects how your business works.",
  },
  {
    question: "What if a homeowner needs urgent help?",
    answer:
      "You decide which situations need your team’s attention and what next step to give the homeowner. That helps people know who to contact and lets your team prioritize the requests it can help with.",
  },
  {
    question: "What if a homeowner still needs help scheduling?",
    answer:
      "Your team can follow up with the homeowner’s permission. You’ll have the details they already shared so you can offer a time or pick up the conversation without starting from scratch.",
  },
  {
    question: "Who looks after the site when my business changes?",
    answer:
      "We do. Tell us when your hours, services, or coverage change, and we’ll help keep what homeowners see current. That gives your team one less thing to manage while you’re serving customers.",
  },
  {
    question: "What happens to my website if I cancel ongoing management?",
    answer:
      "You retain ownership of your website. If you cancel ongoing management, we’ll hand over your website files and content. Hosting and AI services can be transferred where supported or discontinued, as agreed during the handover.",
  },
  {
    question: "How will I know if it’s bringing in work?",
    answer:
      "Each month, we’ll review how people found you, which inquiries fit the work you do, and how many visits were booked. We’ll talk through where homeowners got stuck so you can decide what to improve next.",
  },
  {
    question: "How do I judge whether it’s worth the cost?",
    answer: `Divide the current ${monthlyPrice} monthly management fee by what a typical job earns after direct costs, then round up. That’s how many additional jobs would cover the current monthly fee. Factor in the separate one-time setup fee and any agreed additional charges when evaluating the service.`,
  },
]
