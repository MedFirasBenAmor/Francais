import type { Session } from "@/types/evaluation";

const students = [
  { id: "s1", firstName: "Lina", lastName: "Ben Salem" },
  { id: "s2", firstName: "Youssef", lastName: "Trabelsi" },
  { id: "s3", firstName: "Inès", lastName: "Mansour" },
  { id: "s4", firstName: "Adam", lastName: "Gharbi" },
  { id: "s5", firstName: "Maya", lastName: "Jaziri" },
  { id: "s6", firstName: "Sami", lastName: "Ayari" },
];

export const demoSession: Session = {
  id: "demo-session",
  title: "Convaincre par la parole",
  date: "2026-11-12",
  className: "2de B — Français",
  participants: students,
  status: "active",
  isDemo: true,
  rubricVersion: "1.0",
  updatedAt: "2026-11-12T09:00:00.000Z",
  presentations: [
    { id: "p1", title: "Les réseaux sociaux et l’information", speakers: [students[0], students[1]], order: 1, status: "completed" },
    { id: "p2", title: "Faut-il limiter l’usage du téléphone ?", speakers: [students[2]], order: 2, status: "in-progress" },
    { id: "p3", title: "La lecture à l’ère numérique", speakers: [students[3], students[4]], order: 3, status: "upcoming" },
    { id: "p4", title: "L’intelligence artificielle à l’école", speakers: [students[5]], order: 4, status: "upcoming" },
  ],
};

export const demoStats = { evaluations: 18, completed: 1 };
