export const PROFILE = {
  name: "Siddharth Tyagi",
  heroLines: ["SIDDHARTH", "TYAGI"],
  handle: "Sidtyagi001",
  brand: "The AI Operations Builder",
  role: "Data Annotation Engineer, Team Lead",
  bio: "Data Annotation Engineer & Team Lead focused on computer vision dataset pipelines, quality review, and automated labeling workflows.",
  siteUrl: "https://sidtyagi001.github.io",
  githubUrl: "https://github.com/Sidtyagi001",
  linkedinUrl: "https://www.linkedin.com/in/get-siddharth-tyagi/",
  resumeUrl:
    "https://drive.google.com/drive/folders/1lXiFum1XMebWZEgbYsCb77ZXFlmCreq_?usp=sharing",
  email: "sidtyagi9968@gmail.com",
  emailHref: "mailto:sidtyagi9968@gmail.com",
  experience: [
    {
      cls: "cls: lead",
      badge: "Leading 8–10 people",
      title: "Team Lead",
      company: "KoiReader Technologies",
      period: "Jan 2026 – Present",
      bullets: [
        "Leading a team of 8–10 annotators and reviewers for computer vision workflows.",
        "Coordinating annotation quality, task allocation, and review guidelines across active datasets.",
      ],
    },
    {
      cls: "cls: review",
      badge: null,
      title: "Data Annotator & Reviewer",
      company: "KoiReader Technologies",
      period: "Feb 2023 – Dec 2025",
      bullets: [
        "Produced and reviewed labeled visual datasets supporting computer vision tasks.",
        "Verified annotation consistency and adherence to labeling specifications.",
      ],
    },
    {
      cls: "cls: annotation",
      badge: null,
      title: "Annotation Executive",
      company: "AIMonk",
      period: "Sep 2022 – Feb 2023",
      bullets: [
        "Executed data labeling tasks for computer vision datasets.",
      ],
    },
  ],
  education: {
    degree: "B.Tech in Information Technology",
    institution: "IET Dr. Ram Manohar Lohia Avadh University",
    period: "2018 – 2022",
  },
  skills: [
    {
      id: "cls_vision",
      label: "CLS_VISION",
      title: "Annotation & Vision",
      items: [
        "Computer Vision Data Annotation",
        "Annotation Quality Review",
        "YOLO Auto-Annotation",
        "LabelMe JSON Export",
      ],
    },
    {
      id: "cls_tools",
      label: "CLS_TOOLS",
      title: "Tooling & Code",
      items: ["Python", "Google Colab", "GitHub"],
    },
    {
      id: "cls_lead",
      label: "CLS_LEAD",
      title: "Leadership & Delivery",
      items: ["Team Leadership (8–10 people)", "Review Coordination"],
    },
  ],
  highlight: {
    tag: "FEATURED_TOOL",
    title: "YOLO Auto-Annotation Tool",
    description:
      "YOLO + Segment Anything (SAM) auto-annotation → LabelMe JSON polygons, human review queue, and precision / recall / mask IoU evaluation. CLI + Python API + Google Colab notebook.",
    tags: ["Python", "Google Colab", "YOLO", "SAM", "LabelMe JSON"],
    repoUrl: "https://github.com/Sidtyagi001/yolo-auto-annotate",
    demoUrl:
      "https://colab.research.google.com/github/Sidtyagi001/yolo-auto-annotate/blob/main/notebooks/auto_annotate.ipynb",
  },
} as const;
