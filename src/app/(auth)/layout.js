export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
        {children}
      </div>
    </div>
  );
}

