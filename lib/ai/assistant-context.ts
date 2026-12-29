import "server-only";

import {
  getPortfolioExperience,
  getPortfolioProfile,
  getPortfolioProjects,
  getPortfolioSkills,
  getSiteSettings,
} from "@/lib/portfolio-data";

import { buildAssistantContext, type AssistantContext } from "./assistant-context-core";

export async function getAssistantContext(question: string): Promise<AssistantContext> {
  const [profile, projects, skillGroups, settings, experience] = await Promise.all([
    getPortfolioProfile(),
    getPortfolioProjects(),
    getPortfolioSkills(),
    getSiteSettings(),
    getPortfolioExperience(),
  ]);

  return buildAssistantContext(question, {
    // Intentionally omit email, phone, location, URLs, admin data, and contact messages.
    profile: {
      name: profile.name,
      role: profile.role,
      subtitle: profile.subtitle,
      summary: profile.summary,
      stackLine: profile.stackLine,
      availability: profile.availability,
    },
    experience: experience.map(({company,title,role,subtitle,dateRange,description})=>({company:company||title,role:role||subtitle,dateRange,description})),
    projects: projects.map((project) => ({
      name: project.name,
      slug: project.slug,
      label: project.label,
      description: project.description,
      stack: project.stack,
      metric: project.metric,
      spotlightTitle: project.spotlightTitle,
      spotlightSubtitle: project.spotlightSubtitle,
      spotlightDescription: project.spotlightDescription,
    })),
    skillGroups,
    site: {
      stack:["Next.js","React","TypeScript","Tailwind CSS","Prisma","PostgreSQL"],
      contactFormEnabled: settings.contactFormEnabled,
      showDownloadCvButton: settings.showDownloadCvButton,
    },
  });
}
