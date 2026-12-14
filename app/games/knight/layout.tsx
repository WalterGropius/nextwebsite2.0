import { drillMetadata } from "../meta"

export const metadata = drillMetadata("knight")

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
