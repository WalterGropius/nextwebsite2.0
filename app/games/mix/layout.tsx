import { drillMetadata } from "../meta"

export const metadata = drillMetadata("mix")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
