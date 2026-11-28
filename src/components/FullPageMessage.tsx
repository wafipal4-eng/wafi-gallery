export default function FullPageMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center px-4 text-center text-gray-600">
      <div>{children}</div>
    </div>
  );
}
