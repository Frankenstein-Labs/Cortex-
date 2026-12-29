"use client";
import Link from "next/link";
import { useState, useRef } from "react";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { signin, signinWithOAuth } from "@/app/(auth)/actions";
import { HCAPTCHA_SITE_KEY_PUBLIC } from "@/utils/constants";
import { Provider } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { GitHubLogo, GoogleLogoColored } from "@/components/ui/icons";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { SignInFormData, signInSchema } from "@/utils/form-schema";
import { useSearchParams } from "next/navigation";
import { useToggle } from "@/hooks/useToggle";
import { isNextRedirectError } from "@/lib/utils";
import type { AuthProviders } from "@/lib/auth-providers";

const AUTH_MESSAGE_LABELS: Record<string, string> = {
  "cannot-verify-otp":
    "We couldn't verify your confirmation link. Please sign in or request a new link.",
};

const OAUTH_PROVIDERS = [
  {
    id: "google" as const,
    label: "Google",
    Icon: GoogleLogoColored,
    iconClassName: "text-primary-foreground",
  },
  {
    id: "github" as const,
    label: "GitHub",
    Icon: GitHubLogo,
    iconClassName: "text-ink-secondary",
  },
];

export default function SignIn({
  next = "/dashboard",
  providers,
}: {
  next?: string;
  providers?: AuthProviders;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthSubmitting, setIsOAuthSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const captcha = useRef<HCaptcha>(null);
  const searchParams = useSearchParams();
  const callbackForDesktopApp = searchParams?.get("callback") ?? "";
  const urlMessage = searchParams?.get("message");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    urlMessage ? (AUTH_MESSAGE_LABELS[urlMessage] ?? urlMessage) : null,
  );
  const availableProviders = OAUTH_PROVIDERS.filter(
    (provider) => providers?.[provider.id] !== false,
  );

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleSignIn = async (data: SignInFormData) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      if (!captchaToken) {
        setErrorMessage("Please complete the CAPTCHA");
        return;
      }

      const formData = new FormData();
      formData.append("email", data.email);
      formData.append("password", data.password);
      formData.append("captchaToken", captchaToken);

      const response = await signin(formData, callbackForDesktopApp, next);
      if (response?.error) {
        setErrorMessage(response.error);
      } else {
        form.reset();
      }
    } catch (error) {
      if (isNextRedirectError(error)) {
        throw error;
      }
      setErrorMessage("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
      captcha.current?.resetCaptcha();
      setCaptchaToken(undefined);
    }
  };

  const handleOAuthSignIn = async (provider: Provider) => {
    if (isOAuthSubmitting) return;
    setIsOAuthSubmitting(true);
    setErrorMessage(null);
    try {
      await signinWithOAuth(provider, callbackForDesktopApp, next);
    } catch (error) {
      if (isNextRedirectError(error)) {
        throw error;
      }
      setErrorMessage("An unexpected error occurred. Please try again.");
      setIsOAuthSubmitting(false);
    }
  };

  const [isPasswordVisible, togglePasswordVisibility] = useToggle(false);

  return (
    <section className="relative">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="pb-12 pt-32 md:pb-20 md:pt-40">
          <div className="md:pb-17 mx-auto max-w-3xl pb-10 text-center text-3xl lg:text-4xl">
            <h1 className="h1">Welcome back</h1>
          </div>

          <div className="mx-auto max-w-sm">
            {availableProviders.map(
              ({ id, label, Icon, iconClassName }, index) => (
                <form
                  key={id}
                  className={index > 0 ? "-mx-3 flex flex-wrap" : undefined}
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleOAuthSignIn(id);
                  }}
                >
                  <div className={index > 0 ? "mt-3 w-full px-3" : undefined}>
                    <Button
                      type="submit"
                      size="lg"
                      variant="authgroup"
                      disabled={isOAuthSubmitting}
                      className="relative flex w-full items-center rounded-md px-0"
                    >
                      <Icon
                        className={`mx-1 h-4 w-4 shrink-0 ${iconClassName}`}
                      />
                      <span className="">Sign in with {label}</span>
                    </Button>
                  </div>
                </form>
              ),
            )}
            <div className="my-6 flex items-center">
              <div
                className="mr-3 grow border-t border-dotted border-border"
                aria-hidden="true"
              />
              <div className="text-ink-tertiary">
                Or, sign in with your email
              </div>
              <div
                className="ml-3 grow border-t border-dotted border-border"
                aria-hidden="true"
              />
            </div>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(handleSignIn)}
                className="space-y-4"
              >
                <FormField
                  name="email"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel htmlFor="email">Email</FormLabel>
                      <FormControl>
                        <Input
                          id="email"
                          type="email"
                          placeholder="helloworld@email.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  name="password"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel htmlFor="password">Password</FormLabel>
                      <FormControl>
                        <Input
                          id="password"
                          type={isPasswordVisible ? "text" : "password"}
                          placeholder="********"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Label className="flex items-center">
                  <Checkbox
                    className="rounded"
                    checked={isPasswordVisible}
                    onCheckedChange={togglePasswordVisibility}
                  />
                  <span className="ml-2 cursor-pointer text-muted-foreground">
                    Show Password
                  </span>
                </Label>
                <div className="flex justify-between">
                  <Label className="flex items-center">
                    <Checkbox className="rounded" />
                    <span className="ml-2 cursor-pointer text-muted-foreground">
                      Keep me signed in
                    </span>
                  </Label>
                  <Link
                    href="/reset-password"
                    className="text-muted-foreground transition duration-150 ease-in-out"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <div className="flex justify-center">
                  <HCaptcha
                    ref={captcha}
                    sitekey={HCAPTCHA_SITE_KEY_PUBLIC}
                    onVerify={(token) => {
                      setCaptchaToken(token);
                    }}
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-md"
                  disabled={isSubmitting}
                  isLoading={isSubmitting}
                >
                  {isSubmitting ? "Signing in..." : "Sign In"}
                </Button>

                {errorMessage && (
                  <p className="text-center text-destructive">{errorMessage}</p>
                )}
              </form>
            </Form>

            <div className="mt-6 text-center text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                href={
                  callbackForDesktopApp
                    ? `/signup?callback=${encodeURIComponent(callbackForDesktopApp)}`
                    : "/signup"
                }
                className="text-ink-soft transition duration-150 ease-in-out hover:text-primary-800"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
