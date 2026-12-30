"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckIcon, EllipsisVerticalIcon } from "@heroicons/react/20/solid";
import { CreditCard, Info, Lock, ReceiptText, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "./ui/dropdown-menu";
import DownloadFeedbackForm from "./ui/download-feedback-form";
import Footer from "./footer";
import CTA from "./cta";
import { cn } from "@/lib/utils";
import { PricingPageProps } from "@/types/pricing";
import { useCheckout } from "@/hooks/useCheckout";
import { useTopUpCheckout } from "@/hooks/useTopUpCheckout";
import { useDownload } from "@/hooks/useDownload";
import { CONTACT_EMAIL, STRIPE_PRICE_IDS } from "@/utils/constants";

const PRO_PRICE = 15;

const PRO_FEATURES = [
  "Full access to Cortex Router & hosted servers",
  "Monthly refill of Cortex Credits for market-leading models",
  "Zero data retention policy with Anthropic",
  "Direct support from the founders and contributors",
  "Top-ups and usage beyond your monthly credits",
];

const ENTERPRISE_FEATURES = [
  "Volume pricing on seats and Cortex Credits",
  "Centralized billing and admin dashboard",
  "Zero data retention policy with Anthropic",
  "Onboarding and support from the founders",
];

const CREDIT_PACKS: { amount: number | "custom"; label: string }[] = [
  { amount: 5, label: "$5" },
  { amount: 10, label: "$10" },
  { amount: 25, label: "$25" },
  { amount: 50, label: "$50" },
  { amount: 100, label: "$100" },
  { amount: "custom", label: "Custom" },
];

const PAYMENT_FACTS = [
  {
    icon: Lock,
    title: "Card details stay with Stripe",
    body: "Every payment runs through Stripe Checkout. Cortex never sees or stores your card number.",
  },
  {
    icon: RefreshCcw,
    title: "Cancel whenever you want",
    body: "Stop the subscription from your dashboard in one click. You keep access until the end of the paid period.",
  },
  {
    icon: CreditCard,
    title: "Top-ups never expire",
    body: "Extra credits are used only after your monthly Cortex Credits run out, and they carry over month to month.",
  },
  {
    icon: ReceiptText,
    title: "Billing in one place",
    body: "Plan, invoices, credits and cancellation all live in the dashboard, under the same account.",
  },
];

const PAYMENT_FAQ = [
  {
    question: "What exactly am I paying for?",
    answer:
      "Two things: the monthly Cortex subscription, which includes a refill of Cortex Credits, and optional credit top-ups once those monthly credits are used.",
  },
  {
    question: "How do I pay?",
    answer:
      "Pick a plan or a credit pack, then pay by card on Stripe Checkout. You need a Cortex account so the purchase is attached to the right workspace.",
  },
  {
    question: "Can I change or cancel my plan?",
    answer:
      "Yes. Open your dashboard to cancel the subscription or buy more credits. Cancelling keeps the plan active until the end of the current billing period.",
  },
  {
    question: "What happens when I run out of credits?",
    answer:
      "Your monthly credits apply first. When they are gone, top-up credits are used, and you can buy more at any time from this page.",
  },
];

const PlanFeature = ({ children }: { children: React.ReactNode }) => (
  <li className="flex items-start gap-2 text-base text-ink-secondary">
    <CheckIcon
      className="h-5 w-5 flex-shrink-0 stroke-[4] text-foreground"
      aria-hidden="true"
    />
    <span>{children}</span>
  </li>
);

const FreePlanCard = () => {
  const [detectedOS, setDetectedOS] = useState<string | null>(null);
  const {
    downloadLink,
    handleDownload,
    showFeedback,
    setShowFeedback,
    handleFeedbackSubmit,
  } = useDownload();

  useEffect(() => {
    const userAgent = window.navigator.userAgent;
    if (userAgent.indexOf("Win") !== -1) setDetectedOS("windows");
    if (userAgent.indexOf("Mac") !== -1) setDetectedOS("darwin-arm64");
    if (userAgent.indexOf("Linux") !== -1) setDetectedOS("linux");
  }, []);

  const downloadLabel: Record<string, string> = {
    windows: "Windows",
    "darwin-arm64": "MacOS (Silicon)",
    "intel-x64": "MacOS (Intel)",
    linux: "Linux",
  };

  return (
    <Card className="flex h-full flex-col border-2 border-border bg-card shadow-none">
      <div className="flex flex-col border-b-2 border-border p-5">
        <p className="text-sm text-ink-secondary">Free</p>
        <p className="mt-1 text-2xl font-medium text-foreground">$0</p>
        <p className="mt-1 text-ink-secondary">
          Download the editor and try Cortex with your own key or local models.
        </p>
      </div>
      <div className="flex flex-grow flex-col justify-between p-5">
        <ul className="space-y-3" aria-label="Features of the free plan">
          <PlanFeature>Free trial of hosted models</PlanFeature>
          <PlanFeature>Bring your own API key</PlanFeature>
          <PlanFeature>Community Discord server</PlanFeature>
        </ul>
        <div className="mt-6 flex w-full flex-col items-center gap-2">
          <DownloadFeedbackForm
            isOpen={showFeedback}
            onClose={() => setShowFeedback(false)}
            onSubmit={handleFeedbackSubmit}
          />
          {downloadLink !== undefined && (
            <p className="text-ink-tertiary">
              Your download should have started, if it hasn&apos;t, click{" "}
              <a
                className="cursor-pointer text-primary-700 transition-colors hover:text-primary-800"
                href={downloadLink}
              >
                here
              </a>
              .
            </p>
          )}
          <div className="flex w-full gap-2">
            <Button
              className="flex-1 bg-foreground font-semibold text-background hover:bg-ink-soft"
              onClick={() => handleDownload(detectedOS ?? "windows")}
            >
              {detectedOS
                ? `Download for ${downloadLabel[detectedOS]}`
                : "Download"}
            </Button>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  className="bg-surface-muted px-2 hover:bg-surface-strong"
                  aria-label="Choose another platform"
                >
                  <EllipsisVerticalIcon className="h-6 w-6 text-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="bottom"
                align="end"
                className="w-fit border border-border/50 bg-background p-1"
              >
                {["windows", "darwin-arm64", "intel-x64", "linux"].map((os) => (
                  <DropdownMenuItem
                    key={os}
                    className="flex w-full items-center gap-2 rounded px-2 py-1.5 font-medium focus:bg-surface-hover"
                    onSelect={() => handleDownload(os)}
                  >
                    {downloadLabel[os]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </Card>
  );
};

const ProPlanCard = ({ user }: { user: PricingPageProps["user"] }) => {
  const { handleCheckout, isSubmitting } = useCheckout(user);

  return (
    <Card className="flex h-full flex-col border-2 border-brand-border bg-brand-soft shadow-none">
      <div className="flex flex-col border-b-2 border-border p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-ink-secondary">Cortex Pro</p>
          <Badge className="text-xs">Most popular</Badge>
        </div>
        <p className="mt-1 flex items-baseline gap-1 text-2xl font-medium text-foreground">
          ${PRO_PRICE}
          <small className="text-base font-medium text-ink-secondary">
            /month
          </small>
        </p>
        <p className="mt-1 text-ink-secondary">
          The monthly subscription, with a refill of Cortex Credits every month.
        </p>
      </div>
      <div className="flex flex-grow flex-col justify-between p-5">
        <ul className="space-y-3" aria-label="Features of the Cortex Pro plan">
          {PRO_FEATURES.map((feature) => (
            <PlanFeature key={feature}>{feature}</PlanFeature>
          ))}
        </ul>
        <Button
          className="relative z-10 mt-6 w-full bg-foreground font-semibold text-background hover:bg-ink-soft"
          onClick={() => handleCheckout(STRIPE_PRICE_IDS.MONTHLY)}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          aria-label="Pay for the Cortex Pro plan"
        >
          {isSubmitting ? "Opening payment..." : `Pay $${PRO_PRICE} / month`}
        </Button>
      </div>
    </Card>
  );
};

const EnterprisePlanCard = () => (
  <Card className="flex h-full flex-col border-2 border-border bg-card shadow-none">
    <div className="flex flex-col border-b-2 border-border p-5">
      <p className="text-sm text-ink-secondary">Enterprise</p>
      <p className="mt-1 text-2xl font-medium text-foreground">Bulk pricing</p>
      <p className="mt-1 text-ink-secondary">
        For teams that buy seats and credits in volume.
      </p>
    </div>
    <div className="flex flex-grow flex-col justify-between p-5">
      <ul className="space-y-3" aria-label="Features of the Enterprise plan">
        {ENTERPRISE_FEATURES.map((feature) => (
          <PlanFeature key={feature}>{feature}</PlanFeature>
        ))}
      </ul>
      <Button
        asChild
        className="mt-6 w-full bg-surface-muted font-semibold text-foreground hover:bg-surface-strong"
      >
        <a href={`mailto:${CONTACT_EMAIL}?subject=Cortex%20Enterprise`}>
          Contact us
        </a>
      </Button>
    </div>
  </Card>
);

const CreditPacks = ({ user }: { user: PricingPageProps["user"] }) => {
  const [selected, setSelected] = useState<number | "custom">(25);
  const { handleTopUpCheckout, isSubmitting } = useTopUpCheckout(user);

  return (
    <div className="w-full rounded-xl border-2 border-border bg-card p-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-medium text-foreground">
            Add Cortex Credits
          </h2>
          <p className="text-ink-secondary">
            One-off payment, used only after your monthly credits are gone.
          </p>
        </div>
        <PayAsYouGoTooltip />
      </div>

      <div
        className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        role="radiogroup"
        aria-label="Credit pack amount"
      >
        {CREDIT_PACKS.map((pack) => {
          const isSelected = selected === pack.amount;
          return (
            <button
              key={String(pack.amount)}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelected(pack.amount)}
              className={cn(
                "rounded-lg border-2 p-4 text-left transition-colors",
                isSelected
                  ? "border-brand bg-brand-soft"
                  : "border-border bg-surface hover:bg-surface-hover",
              )}
            >
              <span className="block text-lg font-semibold text-foreground">
                {pack.label}
              </span>
              <span className="block text-xs text-ink-tertiary">
                {pack.amount === "custom" ? "you choose" : "of credits"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-tertiary">
          Credits are added to the account you are signed in with.
        </p>
        <Button
          className="w-full bg-foreground font-semibold text-background hover:bg-ink-soft sm:w-auto"
          onClick={() => handleTopUpCheckout(selected)}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting
            ? "Opening payment..."
            : selected === "custom"
              ? "Choose an amount"
              : `Pay $${selected} for credits`}
        </Button>
      </div>
    </div>
  );
};

const PaymentFacts = () => (
  <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
    {PAYMENT_FACTS.map(({ icon: Icon, title, body }) => (
      <div
        key={title}
        className="rounded-xl border border-border bg-surface p-5"
      >
        <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
        <p className="mt-3 font-medium text-foreground">{title}</p>
        <p className="mt-1 text-sm text-ink-secondary">{body}</p>
      </div>
    ))}
  </div>
);

const PricingPage: React.FC<PricingPageProps> = ({ user }) => (
  <>
    <section
      className="mt-[122px] w-full px-3"
      aria-labelledby="payment-heading"
    >
      <div className="mx-auto flex max-w-[1049px] flex-col gap-8 pb-16">
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-secondary">PAYMENT</p>
          <h1
            id="payment-heading"
            className="text-[44px] font-medium leading-tight tracking-tight"
          >
            Pay for your plan, right here.
          </h1>
          <p className="max-w-2xl text-lg text-ink-secondary">
            Choose a plan or top up Cortex Credits. Payments are processed by
            Stripe, and everything stays attached to your Cortex account.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <FreePlanCard />
          <ProPlanCard user={user} />
          <EnterprisePlanCard />
        </div>

        <CreditPacks user={user} />

        <PaymentFacts />

        <div className="w-full rounded-xl border-2 border-border bg-card p-5">
          <h2 className="text-xl font-medium text-foreground">
            Payment questions
          </h2>
          <Accordion type="single" collapsible className="mt-2 w-full">
            {PAYMENT_FAQ.map((item, index) => (
              <AccordionItem key={item.question} value={`item-${index}`}>
                <AccordionTrigger className="text-left text-base">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-ink-secondary">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-4 text-sm text-ink-tertiary">
            Something unclear? Write to{" "}
            <a
              className="text-primary-700 underline hover:text-primary-800"
              href={`mailto:${CONTACT_EMAIL}`}
            >
              {CONTACT_EMAIL}
            </a>{" "}
            or open your{" "}
            <Link
              href="/dashboard"
              className="text-primary-700 underline hover:text-primary-800"
            >
              dashboard
            </Link>
            .
          </p>
        </div>
      </div>
    </section>

    <div className="my-[30px] block h-3 w-full bg-surface lg:hidden"></div>

    <CTA />
    <Footer />
  </>
);

export default PricingPage;

export const PearCreditsTooltip = ({ type }: { type: string }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <TooltipProvider>
      <Tooltip open={isOpen} onOpenChange={setIsOpen} delayDuration={50}>
        <TooltipTrigger asChild>
          <Info
            className="mb-0.5 ml-1 inline-flex h-4 w-4 flex-shrink-0 cursor-pointer"
            onClick={() => setIsOpen((prev) => !prev)}
          />
        </TooltipTrigger>
        <TooltipContent sideOffset={5}>
          <p className="max-w-[250px]">
            Current built-in models for this plan include (but not limited to)
            <ul className="list-disc pl-4">
              <li>Cortex Model</li>
              <li>Claude 3.7 Sonnet</li>
              <li>Claude 3.5 Sonnet</li>
              <li>GPT4o</li>
              <li>Deepseek R1</li>
              <li>o1</li>
              <li>o3-mini</li>
              <li>Gemini 1.5 Pro</li>
              <li>Claude 3.5 Haiku (unlimited)</li>
            </ul>
            <br />
            Your Cortex Credits usage depends on the price of the underlying
            LLM, and your prompt&apos;s input and output sizes.
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export const PayAsYouGoTooltip = () => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <TooltipProvider>
      <Tooltip open={isOpen} onOpenChange={setIsOpen} delayDuration={50}>
        <TooltipTrigger asChild>
          <Info
            className="mb-0.5 ml-1 inline-flex h-4 w-4 flex-shrink-0 cursor-pointer"
            onClick={() => setIsOpen((prev) => !prev)}
          />
        </TooltipTrigger>
        <TooltipContent sideOffset={5}>
          <p className="max-w-[250px]">
            If you happen to run out of credits (which is unlikely), you can
            switch to a{" "}
            <Link
              href="/pay-as-you-go"
              className="text-primary-700 hover:text-primary-800"
            >
              pay-as-you-go extra credit plan
            </Link>
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
