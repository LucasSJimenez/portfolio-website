import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact | Portfolio",
  description: "Send a message to discuss questions or opportunities.",
};

export default function ContactPage() {
  return (
    <>
      <h1>Contact</h1>
      <p>Have a question or an opportunity to discuss? Send a message below.</p>
      <ContactForm />
    </>
  );
}
