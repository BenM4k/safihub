import { permanentRedirect } from "next/navigation";

export default function SignUpRedirectPage() {
  permanentRedirect("/register");
}
