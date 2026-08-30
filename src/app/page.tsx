import { TaskManager } from "@/components/task-manager";

export default function Home() {
  return (
    <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <TaskManager />
    </main>
  );
}
