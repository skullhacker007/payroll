import { AuthForm } from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <AuthForm
      role="user"
      showDevDemoLogin={process.env.NODE_ENV === "development"}
    />
  );
}
