export interface ProjectTask {
  id: string;
  name: string;
  projectName: string;
}

const TASKS_ENDPOINT = "https://api.realintelligence.com/api/specific-wmc-tasks-email.py";

export async function fetchTasks(email: string): Promise<ProjectTask[]> {
  const url = `${TASKS_ENDPOINT}?orgId=00D5e000000HEcP&email=${encodeURIComponent(email)}&sandbox=False`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch tasks: ${response.status}`);

  const text = await response.text();
  const parser = new DOMParser();
  const xml = parser.parseFromString(text, "text/xml");

  const records = xml.querySelectorAll("record");
  const tasks: ProjectTask[] = [];

  records.forEach((record) => {
    const id = record.querySelector("id")?.textContent?.trim() || "";
    const name = record.querySelector("name")?.textContent?.trim() || "";
    const projectName = record.querySelector("project_name")?.textContent?.trim() || "Unassigned";

    if (id && name) {
      tasks.push({ id, name, projectName });
    }
  });

  return tasks;
}

export function groupTasksByProject(tasks: ProjectTask[]): Record<string, ProjectTask[]> {
  return tasks.reduce((acc, task) => {
    if (!acc[task.projectName]) acc[task.projectName] = [];
    acc[task.projectName].push(task);
    return acc;
  }, {} as Record<string, ProjectTask[]>);
}
