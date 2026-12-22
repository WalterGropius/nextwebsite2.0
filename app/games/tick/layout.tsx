import { drillMetadata } from "../meta"

export const metadata = drillMetadata("tick")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
