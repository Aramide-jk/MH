"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { useCustomerContext } from "@/lib/customer-context";
import styles from "@/features/account/account.module.css";

const schema = z.object({
  name: z.string(),
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
  role: z.enum(["customer", "vendor"]),
  kitchenName: z.string(),
});
type FormValues = z.infer<typeof schema>;

export function AuthScreen() {
  const router = useRouter();
  const { pendingIntent, setPendingIntent, setSignedIn } = useCustomerContext();
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [message, setMessage] = useState("");
  const [submitError, setSubmitError] = useState("");
  const { formState: { errors, isSubmitting, isValid }, handleSubmit, register, reset } = useForm<FormValues>({
    defaultValues: { name: "", email: "", password: "", role: "customer", kitchenName: "" },
    mode: "onChange",
    resolver: zodResolver(schema),
  });

  const changeMode = (next: "signin" | "create") => {
    setMode(next);
    setMessage("");
    setSubmitError("");
    reset({ name: "", email: "", password: "", role: "customer", kitchenName: "" });
  };

  const onSubmit = handleSubmit(async ({ name, email, password, role, kitchenName }) => {
    setSubmitError("");
    setMessage(mode === "signin" ? "Signing you in…" : "Creating your account…");
    const response = await fetch(mode === "signin" ? "/api/auth/sign-in" : "/api/auth/sign-up", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mode === "signin" ? { email, password } : { name, email, password, role, ...(role === "vendor" ? { kitchenName } : {}) }),
    });
    const result = await response.json() as { error?: string; destination?: string; emailConfirmationRequired?: boolean };
    if (!response.ok) {
      setMessage("");
      setSubmitError(result.error ?? "We couldn’t complete your request. Please try again.");
      return;
    }
    setSignedIn(true);
    const destination = pendingIntent ?? result.destination ?? "/discover";
    setPendingIntent(null);
    setMessage(result.emailConfirmationRequired ? "Check your email to confirm your account, then sign in." : mode === "signin" ? "Signed in successfully." : "Account created successfully.");
    if (!result.emailConfirmationRequired) router.push(destination);
  });

  const previewAlternative = (label: string) => {
    setSubmitError("");
    setMessage(`${label} is represented as a frontend preview. No account was created.`);
  };

  return (
    <div className={styles.accountHero}>
      <section className={styles.authMedia} aria-label="MealHrs food discovery">
        <div className={styles.authMediaCopy}>
          <p className={styles.eyebrow} style={{ color: "#fff" }}>Food worth finding</p>
          <p className={styles.authPromise}>Follow kitchens you love. Order when it matters.</p>
          <p>From meals available now to Sunday drops planned ahead.</p>
        </div>
      </section>
      <section className={styles.authPanel}>
        <div className={styles.authBox}>
          <Logo className={styles.authBrand ?? ""} />
          <div className={styles.authTabs} role="group" aria-label="Account mode">
            <button type="button" aria-pressed={mode === "signin"} onClick={() => changeMode("signin")}>Sign in</button>
            <button type="button" aria-pressed={mode === "create"} onClick={() => changeMode("create")}>Create account</button>
          </div>
          <h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p className={styles.intro}>{mode === "signin" ? "Sign in to order, follow kitchens and keep your saved meals together." : "Save meals, follow kitchens and keep every order in one place."}</p>
          <button className={styles.socialButton} type="button" onClick={() => previewAlternative("Google sign-in")}>Continue with Google</button>
          <div className={styles.or}>or continue with email and password</div>
          <form className={styles.formStack} onSubmit={onSubmit} noValidate>
            {submitError ? <div className={styles.warning} role="alert" tabIndex={-1}>{submitError}</div> : null}
            {mode === "create" ? <label className={styles.field} htmlFor="auth-name"><span>Full name</span><input id="auth-name" className={styles.input} autoComplete="name" {...register("name")} /></label> : null}
            <label className={styles.field} htmlFor="auth-email">
              <span id="auth-email-label">Email address</span>
              <input
                id="auth-email"
                className={styles.input}
                type="email"
                autoComplete="email"
                placeholder="teni@example.com"
                aria-invalid={errors.email ? "true" : "false"}
                aria-labelledby="auth-email-label"
                aria-describedby={errors.email ? "email-error" : "email-hint"}
                {...register("email")}
              />
              {errors.email ? <small className={styles.error} id="email-error">{errors.email.message}</small> : <small className={styles.hint} id="email-hint">Enter a valid email to continue.</small>}
            </label>
            <label className={styles.field} htmlFor="auth-password">
              <span>Password</span>
              <input id="auth-password" aria-label="Password" className={styles.input} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} aria-invalid={errors.password ? "true" : "false"} {...register("password")} />
              {errors.password ? <small className={styles.error}>{errors.password.message}</small> : <small className={styles.hint}>At least 8 characters.</small>}
            </label>
            {mode === "create" ? <><label className={styles.field} htmlFor="auth-role"><span>Account type</span><select id="auth-role" className={styles.input} {...register("role")}><option value="customer">Customer</option><option value="vendor">Kitchen / vendor</option></select></label><label className={styles.field} htmlFor="auth-kitchen-name"><span>Kitchen name (vendors only)</span><input id="auth-kitchen-name" className={styles.input} autoComplete="organization" {...register("kitchenName")} /></label></> : null}
            <Button block type="submit" disabled={!isValid || isSubmitting} aria-disabled={!isValid || isSubmitting}>
              {isSubmitting ? "Please wait…" : "Continue"}
            </Button>
          </form>
          <Button block variant="ghost" type="button" onClick={() => previewAlternative("Verified phone sign-in")}>Use verified phone number</Button>
          <div className={styles.live} role="status" aria-live="polite">{message}</div>
          <p className={styles.legal}>By continuing, you agree to MealHrs’ customer terms and privacy notice.</p>
          <p className={styles.simulation}>Email/password accounts are secured through Supabase Auth. Google and phone sign-in are not configured yet.</p>
        </div>
      </section>
    </div>
  );
}
