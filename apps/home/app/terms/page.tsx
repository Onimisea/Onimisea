import { LegalDocument, type LegalSection } from "@/components/legal-document"
import { pageMetadata } from "@/lib/page-metadata"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = pageMetadata({
  path: "/terms",
  title: "Terms of Use | Onimisea",
  description:
    "Read the terms governing use of the Onimisea website, Sera, enquiries, appointments and managed services.",
})

const sections: readonly [LegalSection, ...LegalSection[]] = [
  {
    id: "about-these-terms",
    title: "1. About these Terms",
    content: (
      <>
        <p>
          Onimisea is operated by Ahmed Tijani in Nigeria. These Terms of Use
          govern your access to onimisea.com and your use of Sera, our AI
          assistant, and the information, demonstrations and enquiry tools
          available on the website.
        </p>
        <p>
          By using this website, you agree to these Terms. When you choose to
          continue with Sera, you also agree to share information for your
          conversation or requested service as described in our{" "}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: "using-onimisea-and-sera",
    title: "2. Using Onimisea and Sera",
    content: (
      <>
        <p>
          Onimisea provides information about our managed services, products and
          engineering work. Sera is the browser-based AI voice assistant that
          helps you explore this information, understand how our services work
          and determine whether they can meet your needs.
        </p>
        <p>
          You can speak with Sera in your browser, ask questions, explore the
          AI-optimised Website experience and request a meeting or follow-up.
          The conversation and demonstration are free to use and create no
          obligation to purchase a service.
        </p>
        <p>
          Provide accurate information when arranging a meeting or requesting
          services.
        </p>
      </>
    ),
  },
  {
    id: "information-provided-by-sera",
    title: "3. Information provided by Sera",
    content: (
      <>
        <p>
          Sera is designed to answer questions using information we have
          approved and to help us understand your requirements. We aim to keep
          that information accurate, relevant and up to date.
        </p>
        <p>
          AI-generated responses can occasionally be incomplete, inaccurate or
          affected by limitations in the information available to the assistant.
          If your question requires a custom quote, a contractual commitment, a
          decision outside Sera's knowledge or other human judgment, Sera can
          arrange a follow-up with our team.
        </p>
        <p>
          An answer or recommendation from Sera is for general information and
          preliminary guidance. A price quotation, warranty, guarantee, delivery
          commitment or other binding commercial obligation must be confirmed in
          writing by Onimisea.
        </p>
        <p>
          Sera is not an emergency service and should not be relied on for
          urgent medical, safety, financial or legal advice. Seek appropriate
          qualified assistance when necessary.
        </p>
      </>
    ),
  },
  {
    id: "appointments-and-follow-up",
    title: "4. Appointments and follow-up",
    content: (
      <>
        <p>
          If you choose to arrange a meeting, Sera may ask for the information
          necessary to understand your enquiry and make the booking. Sera checks
          available times, confirms your chosen details and submits your booking
          through our scheduling service.
        </p>
        <p>
          An appointment is confirmed when the scheduling service successfully
          creates it and you receive a confirmation. If a booking fails or
          cannot be completed, our team may follow up using the details you
          agreed to provide.
        </p>
        <p>
          You can request a change or cancellation through Sera or follow the
          instructions in your booking confirmation.
        </p>
      </>
    ),
  },
  {
    id: "paid-services-and-products",
    title: "5. Paid services and products",
    content: (
      <>
        <p>
          Onimisea offers managed services, including AI-optimised Website, and
          provides information about products and engineering work. Published
          prices and descriptions explain our current offers. Specific
          requirements may affect the scope, timing and price of a project.
        </p>
        <p>
          Before you become a paying client, we will confirm the agreed scope,
          fees, payment arrangements, deliverables, timelines, support and
          relevant service commitments in a written proposal or service
          agreement. That agreement governs the services you purchase.
        </p>
        <p>
          If you already use a booking or customer management (CRM) system, you
          keep it and your account with that provider. We can add your existing
          booking form to your website and connect a supported CRM as set out in
          your written agreement. You remain responsible for your account, its
          fees and compliance with the provider's terms. The provider is
          responsible for its own system, including its availability and
          features. If you do not have a booking system, we can set up Cal.com
          with you.
        </p>
        <p>
          We work to deliver the agreed services and improve the quality of the
          customer experience. Business outcomes such as the number of
          enquiries, bookings or sales, revenue and search rankings depend on
          factors beyond the website and assistant. Any specific guarantee will
          be stated in your written agreement.
        </p>
        <p>
          Products operated separately from Onimisea may have their own terms
          and privacy policies.
        </p>
      </>
    ),
  },
  {
    id: "information-you-share",
    title: "6. Information you share",
    content: (
      <>
        <p>
          You retain your rights in the information and materials you submit. By
          sharing them with us, you allow us and our relevant service providers
          to process them for the purposes described in our Privacy Policy,
          including understanding your needs, answering questions, arranging
          appointments and providing agreed services. Sera will use Zero Data
          Retention for browser voice conversations when it launches. We retain
          only the information needed to assist you and a short conversation
          summary.
        </p>
        <p>
          Please do not submit confidential information belonging to someone
          else without permission, payment card information, passwords, official
          identification documents or unnecessary sensitive personal information
          through Sera.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "7. Acceptable use",
    content: (
      <>
        <p>
          You agree to use Onimisea and Sera for lawful purposes. You must not
          use the service to impersonate someone else, create fraudulent
          bookings, send harmful or abusive content, intentionally disrupt the
          assistant or website, bypass access or security controls, or attempt
          to access information that you are not authorised to see.
        </p>
        <p>
          We may restrict access when necessary to prevent misuse, protect other
          visitors or preserve the security and availability of our services.
        </p>
      </>
    ),
  },
  {
    id: "intellectual-property",
    title: "8. Intellectual property",
    content: (
      <>
        <p>
          The Onimisea name, logo, website content, designs, software and other
          materials are protected by applicable intellectual property laws and
          belong to Onimisea or their respective owners. You may access and use
          the materials to learn about our work, products and services.
          Commercial reproduction or distribution of material belonging to
          Onimisea requires our permission, unless permitted by law.
        </p>
        <p>
          Ownership and permitted use of work delivered to paying clients are
          set out in the relevant service agreement.
        </p>
      </>
    ),
  },
  {
    id: "third-party-services-availability-and-liability",
    title: "9. Third-party services, availability and liability",
    content: (
      <>
        <p>
          Our AI assistant, scheduling tools, website and email systems use
          third-party services. Separate websites linked from Onimisea have
          their own terms and privacy policies.
        </p>
        <p>
          We take reasonable care to maintain the quality, security and
          availability of Onimisea and Sera. Interruptions, technical issues and
          errors can occur, and we may update, suspend or change features as
          needed.
        </p>
        <p>
          To the extent permitted by law, Onimisea is not liable for indirect
          losses arising from use of the free website or assistant, or decisions
          made solely on the basis of automated responses. Nothing in these
          Terms excludes a liability or right that cannot lawfully be excluded.
          Liability and remedies for paid services are governed by the
          applicable service agreement and law.
        </p>
      </>
    ),
  },
  {
    id: "governing-law-and-updates",
    title: "10. Governing law and updates",
    content: (
      <>
        <p>
          These Terms are governed by the applicable laws of Nigeria, subject to
          any mandatory protections that apply to you in your jurisdiction.
        </p>
        <p>
          If we update these Terms, the current version will be published on
          this page. Material changes will be communicated when required.
        </p>
        <p>
          If you have a question about these Terms, use{" "}
          <strong>Ask Sera</strong> to request clarification or a human
          follow-up.
        </p>
      </>
    ),
  },
]

export default function TermsPage() {
  return (
    <LegalDocument
      title="Terms of"
      titleAccent="Use"
      readLabel="Read the terms"
      lastUpdated="27 December 2026"
      updatedDateTime="2026-12-27"
      sections={sections}
    />
  )
}
