import { redirect } from 'next/navigation'

// Root "/" redirects to the feed.
// Middleware will intercept unauthenticated requests and push to /login.
export default function RootPage() {
  redirect('/feed')
}
