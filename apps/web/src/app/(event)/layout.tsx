export default function RootEventLayout({ children }: { children: React.ReactNode }) {
    return <div className="min-h-screen bg-snow-white dark:bg-matte-black">{children}</div>;
}
