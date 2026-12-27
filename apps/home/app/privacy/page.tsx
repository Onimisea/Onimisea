import { LegalDocument, type LegalSection } from "@/components/legal-document"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { pageMetadata } from "@/lib/page-metadata"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy Policy | Onimisea",
  description:
    "Learn how Onimisea and Sera use, protect and retain personal information when you visit our website or enquire about our services.",
})

const sections: readonly [LegalSection, ...LegalSection[]] = [
  {
    id: "our-approach-to-privacy",
    title: "1. Our approach to privacy",
    content: (
      <>
        <p>
          Onimisea is operated by Ahmed Tijani in Nigeria. This Privacy Policy
          explains how we handle personal information when you visit
          onimisea.com, interact with Sera, enquire about our products or
          services, or arrange a meeting with us.
        </p>
        <p>
          We collect information to understand what you need, give you accurate
          and relevant answers, and provide the highest quality of service if
          you choose to work with us. We limit the information we ask for to
          what is necessary for those purposes.
        </p>
      </>
    ),
  },
  {
    id: "information-we-collect",
    title: "2. Information we collect",
    content: (
      <>
        <p>
          What we collect depends on how you use Onimisea and what you choose to
          share.
        </p>
        <ul>
          <li>
            <strong>Conversation information.</strong> Sera processes your
            spoken questions and microphone audio during the conversation. We
            retain a brief summary of relevant details to understand your
            enquiry and assist you.
          </li>
          <li>
            <strong>Enquiry information.</strong> Details about your business,
            the service or product you are interested in, the challenges you
            want to address, your requirements and your preferred timeframe.
          </li>
          <li>
            <strong>Contact information.</strong> Your name, email address,
            telephone number and preferred way to be contacted, when needed to
            respond, arrange a meeting or provide the requested service.
          </li>
          <li>
            <strong>Appointment information.</strong> Your chosen meeting time,
            time zone, booking details and any necessary information to prepare
            for the meeting.
          </li>
          <li>
            <strong>Website information.</strong> IP address, browser and device
            information, pages visited, referral source and technical or usage
            information generated when you use our website.
          </li>
        </ul>
        <p>
          You can browse the website and ask general questions without giving
          your name or contact details. Sera is designed to collect ordinary
          enquiry and booking information. We do not ask for payment card
          details, passwords, government identification numbers, medical records
          or other sensitive personal information through Sera. Please avoid
          sharing these details.
        </p>
      </>
    ),
  },
  {
    id: "how-and-why-we-use-your-information",
    title: "3. How and why we use your information",
    content: (
      <>
        <p>We use the information you share to:</p>
        <ul>
          <li>
            Understand your needs and provide helpful, accurate information
            about Onimisea, our products and services.
          </li>
          <li>
            Determine whether our services fit your requirements and recommend
            the appropriate next step.
          </li>
          <li>
            Arrange, confirm, reschedule or cancel a meeting or appointment at
            your request.
          </li>
          <li>
            Pass relevant details to our team when your request needs human
            attention and follow up with information you have requested.
          </li>
          <li>
            Prepare proposals, deliver agreed services and support you if you
            become a client or customer.
          </li>
          <li>
            Review unanswered questions, maintain the accuracy of Sera's
            knowledge and improve the quality and reliability of our services.
          </li>
        </ul>
        <p>
          We also process limited technical information to operate and secure
          the website, prevent misuse and understand website performance. We may
          use essential cookies or similar technologies for these functions.
        </p>
        <p>
          Our legal basis for handling this information depends on its purpose.
          We rely on your consent where appropriate, take steps you request
          before entering into a contract, perform agreements with clients,
          pursue our legitimate interests in providing and securing our
          services, and comply with legal obligations.
        </p>
        <p>
          Information collected through Sera is used for these purposes. We do
          not sell your personal information or use the information you share
          with Sera for unrelated advertising.
        </p>
      </>
    ),
  },
  {
    id: "how-sera-handles-your-information",
    title: "4. How Sera handles your information",
    content: (
      <>
        <p>
          Sera is Onimisea's browser-based voice assistant. It processes your
          voice to understand your question and generate a response using
          information we have approved. It may ask follow-up questions to
          clarify your needs, assess whether we can help and collect details
          necessary for your enquiry.
        </p>
        <p>
          Before you start using Sera, we explain how your information will be
          used and give you access to this Privacy Policy and our{" "}
          <Link href="/terms">Terms of Use</Link>. By choosing to continue, you
          agree to share the information needed for your conversation, enquiry
          or booking. You may stop the conversation at any time.
        </p>
        <p>
          When Sera launches, it will use Retell AI with Zero Data Retention
          enabled for browser voice conversations. Retell temporarily processes
          conversation audio and speech-derived text to generate responses and
          deletes recordings, full transcripts and conversation logs after
          processing. Retell may retain limited technical metadata needed to
          operate the service. Onimisea retains only the relevant information
          Sera collects and a short conversation summary for the purposes
          described in this policy. We do not keep voice recordings or full
          conversation transcripts. You may decline microphone access or stop
          the voice conversation at any time. Public website information remains
          available without Sera.
        </p>
        <p>
          Sera may use automated assessments to establish whether an enquiry is
          relevant to our services. You may ask for an explanation or request
          human review at any time. A member of our team handles matters that
          need professional judgment, a custom proposal or further
          clarification.
        </p>
      </>
    ),
  },
  {
    id: "who-receives-your-information",
    title: "5. Who receives your information",
    content: (
      <>
        <p>
          We share relevant information with authorised members of our team and
          the providers that help us operate Onimisea. Each provider receives
          the information necessary for the function it performs.
        </p>
        <Table
          containerClassName="overflow-hidden rounded-xl border border-midnight-navy/15"
          className="table-fixed border-collapse text-left text-sm/6 sm:text-base/7"
        >
          <TableHeader className="bg-midnight-navy text-white">
            <TableRow>
              <TableHead
                scope="col"
                className="w-[38%] px-2 py-3 align-top sm:px-4"
              >
                Service provider
              </TableHead>
              <TableHead scope="col" className="px-2 py-3 align-top sm:px-4">
                Information used and purpose
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow className="border-t border-midnight-navy/15">
              <TableHead
                scope="row"
                className="px-2 py-3 align-top font-semibold [overflow-wrap:anywhere] text-foreground sm:px-4"
              >
                <a href="https://www.retellai.com/legal/privacy-policy">
                  Retell AI
                </a>{" "}
                and its{" "}
                <a href="https://trust.retellai.com/subprocessors">
                  service providers
                </a>
              </TableHead>
              <TableCell className="px-2 py-3 align-top [overflow-wrap:anywhere] sm:px-4">
                Temporary processing of voice audio and speech-derived text to
                understand questions and generate responses, with Zero Data
                Retention required before launch.
              </TableCell>
            </TableRow>
            <TableRow className="border-t border-midnight-navy/15">
              <TableHead
                scope="row"
                className="px-2 py-3 align-top font-semibold [overflow-wrap:anywhere] text-foreground sm:px-4"
              >
                <a href="https://cal.com/privacy">Cal.com</a>
              </TableHead>
              <TableCell className="px-2 py-3 align-top [overflow-wrap:anywhere] sm:px-4">
                Name, email address, selected time and any other details
                required to arrange or manage an appointment.
              </TableCell>
            </TableRow>
            <TableRow className="border-t border-midnight-navy/15">
              <TableHead
                scope="row"
                className="px-2 py-3 align-top font-semibold [overflow-wrap:anywhere] text-foreground sm:px-4"
              >
                <a href="https://resend.com/legal/privacy-policy">Resend</a>
              </TableHead>
              <TableCell className="px-2 py-3 align-top [overflow-wrap:anywhere] sm:px-4">
                Email addresses and the relevant message content, such as an
                enquiry summary or notification, to deliver emails.
              </TableCell>
            </TableRow>
            <TableRow className="border-t border-midnight-navy/15">
              <TableHead
                scope="row"
                className="px-2 py-3 align-top font-semibold [overflow-wrap:anywhere] text-foreground sm:px-4"
              >
                <a href="https://www.cloudflare.com/privacypolicy/">
                  Cloudflare
                </a>
              </TableHead>
              <TableCell className="px-2 py-3 align-top [overflow-wrap:anywhere] sm:px-4">
                Website request and traffic information, such as IP addresses
                and performance data, to host, deliver and secure the site.
              </TableCell>
            </TableRow>
            <TableRow className="border-t border-midnight-navy/15">
              <TableHead
                scope="row"
                className="px-2 py-3 align-top font-semibold [overflow-wrap:anywhere] text-foreground sm:px-4"
              >
                Our hosting and data storage providers
              </TableHead>
              <TableCell className="px-2 py-3 align-top [overflow-wrap:anywhere] sm:px-4">
                The information needed to maintain our application and database,
                including relevant enquiry and appointment records.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <p>
          We may disclose information when required by law or when necessary to
          protect legal rights or the security of our services. Some of our
          providers may process information outside Nigeria. We use appropriate
          safeguards for international transfers in accordance with applicable
          data protection law.
        </p>
      </>
    ),
  },
  {
    id: "how-long-we-keep-your-information",
    title: "6. How long we keep your information",
    content: (
      <>
        <p>
          We keep the relevant enquiry and appointment information and a concise
          conversation summary for as long as necessary to respond to your
          enquiry, prepare for your meeting, maintain service quality and fulfil
          our commitments to you. Limited administrative and technical records
          support the operation and security of the website. Full conversation
          transcripts and audio recordings are excluded from our retained
          records.
        </p>
        <p>
          If you become a client, we retain relevant records for the duration of
          our relationship and for any additional period required to meet legal,
          accounting or contractual obligations. We remove or anonymise
          information when it is no longer needed.
        </p>
      </>
    ),
  },
  {
    id: "how-we-protect-your-information",
    title: "7. How we protect your information",
    content: (
      <>
        <p>
          We use technical and organisational measures designed to safeguard
          information against unauthorised access, misuse, loss or disclosure.
          Access to enquiry information is limited to people and systems that
          need it to perform their responsibilities.
        </p>
        <p>
          We keep the data of businesses using our managed services separate
          from the information of other businesses. Where we operate an
          AI-optimised Website for a client, that business determines how its
          own visitors' information is used under its privacy policy and our
          agreed data-processing arrangements.
        </p>
        <p>
          Clients who already use a booking or customer management (CRM) system,
          such as Jobber or Housecall Pro, keep that system. We can add their
          existing booking form to the website we manage. Information a visitor
          enters in that form goes to the booking provider through the client's
          own account and is handled under the client's and the provider's
          privacy policies. Cal.com handles this information only when the
          client uses Cal.com for bookings. If a client asks us to send enquiry
          details to their CRM, we share the details needed for that purpose.
        </p>
      </>
    ),
  },
  {
    id: "your-choices-and-rights",
    title: "8. Your choices and rights",
    content: (
      <>
        <p>
          You may choose whether to share personal information with Sera.
          Certain services, such as booking a meeting or arranging a follow-up,
          require the details necessary to complete your request.
        </p>
        <p>
          Depending on applicable data protection law, you may request access to
          the personal information we hold about you, have inaccurate
          information corrected, ask for its deletion, restrict or object to
          certain processing, receive your information in a portable format or
          withdraw your consent. You may also request human review of an
          automated assessment. Withdrawal of consent does not affect lawful
          processing that took place before withdrawal.
        </p>
        <p>
          For a privacy question or to exercise your rights, use{" "}
          <strong>Ask Sera</strong> and ask for a human follow-up. We may need
          to verify your identity before acting on your request. You may also
          raise a concern with the{" "}
          <a href="https://ndpc.gov.ng/">Nigeria Data Protection Commission</a>{" "}
          or the relevant authority where applicable.
        </p>
      </>
    ),
  },
  {
    id: "changes-to-this-policy",
    title: "9. Changes to this policy",
    content: (
      <>
        <p>
          We may update this Privacy Policy as our website, services or data
          practices evolve. The current policy will be available on this page,
          and we will communicate material changes when required.
        </p>
      </>
    ),
  },
]

export default function PrivacyPage() {
  return (
    <LegalDocument
      title="Privacy"
      titleAccent="Policy"
      readLabel="Read the privacy policy"
      lastUpdated="27 December 2026"
      updatedDateTime="2026-12-27"
      sections={sections}
    />
  )
}
