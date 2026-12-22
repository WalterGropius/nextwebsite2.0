import { drillMetadata } from "../meta"

export const metadata = drillMetadata("complement")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
