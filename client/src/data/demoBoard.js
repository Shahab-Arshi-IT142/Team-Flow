import { CircleCheckIcon, CircleDashedIcon, ClockIcon } from '../components/icons/index.js'

export const teamMemberCount = 8

export const currentUser = {
  id: 'current-user',
  label: { fa: 'تصویر پروفایل', en: 'Profile' },
  color: 'avatar-primary',
}

export const teamMembers = [
  { id: 'member-1', label: { fa: 'عضو تیم ۱', en: 'Team member 1' }, color: 'avatar-primary' },
  { id: 'member-2', label: { fa: 'عضو تیم ۲', en: 'Team member 2' }, color: 'avatar-success' },
  { id: 'member-3', label: { fa: 'عضو تیم ۳', en: 'Team member 3' }, color: 'avatar-primary' },
  { id: 'member-4', label: { fa: 'عضو تیم ۴', en: 'Team member 4' }, color: 'avatar-success' },
]

export const taskColumns = [
  {
    id: 'todo',
    icon: CircleDashedIcon,
    title: { fa: 'در انتظار انجام', en: 'To do' },
    tasks: [
      {
        id: 'design-sign-in',
        title: { fa: 'طراحی صفحهٔ ورود', en: 'Design the sign-in page' },
        description: {
          fa: 'چیدمان اولیه و حالت‌های ورود را آماده کن.',
          en: 'Prepare the layout and sign-in states.',
        },
        tag: { fa: 'طراحی', en: 'Design' },
        priority: 'high',
        due: { fa: '۲۴ آذر', en: 'Dec 15' },
        createdAt: '2026-12-10T09:00:00.000Z',
        assignees: [teamMembers[1], teamMembers[2]],
      },
      {
        id: 'gather-team-feedback',
        title: { fa: 'جمع‌آوری بازخورد تیم', en: 'Gather team feedback' },
        description: {
          fa: 'نظر اعضا را دربارهٔ جریان فعلی ثبت کن.',
          en: 'Collect feedback on the current workflow.',
        },
        tag: { fa: 'پژوهش', en: 'Research' },
        priority: 'low',
        due: { fa: '۲۶ آذر', en: 'Dec 17' },
        createdAt: '2026-12-11T10:30:00.000Z',
        assignees: [teamMembers[0]],
      },
    ],
  },
  {
    id: 'progress',
    icon: ClockIcon,
    title: { fa: 'در حال انجام', en: 'In progress' },
    tasks: [
      {
        id: 'ui-style-guide',
        title: { fa: 'ساخت راهنمای سبک رابط', en: 'Build the UI style guide' },
        description: {
          fa: 'رنگ‌ها، فاصله‌ها و اجزای پایه را یکپارچه کن.',
          en: 'Unify colors, spacing, and core components.',
        },
        tag: { fa: 'رابط کاربری', en: 'UI' },
        priority: 'medium',
        due: { fa: '۲۵ آذر', en: 'Dec 16' },
        createdAt: '2026-12-09T12:00:00.000Z',
        assignees: [teamMembers[0], teamMembers[3]],
        completionRequest: {
          status: 'pending',
          requestedBy: teamMembers[0],
          requestedAt: '2026-12-24T09:30:00.000Z',
        },
      },
      {
        id: 'review-requirements',
        title: { fa: 'بررسی نیازهای محصول', en: 'Review product requirements' },
        description: {
          fa: 'نیازهای اصلی نسخهٔ نخست را مشخص کن.',
          en: 'Define the essentials for the first release.',
        },
        tag: { fa: 'محصول', en: 'Product' },
        priority: 'high',
        due: { fa: '۲۷ آذر', en: 'Dec 18' },
        createdAt: '2026-12-12T08:45:00.000Z',
        assignees: [teamMembers[2]],
      },
    ],
  },
  {
    id: 'done',
    icon: CircleCheckIcon,
    title: { fa: 'انجام‌شده', en: 'Done' },
    tasks: [
      {
        id: 'project-structure',
        title: { fa: 'تعریف ساختار اولیه پروژه', en: 'Set up the project structure' },
        description: {
          fa: 'پوشه‌های کلاینت و سرور را ایجاد کن.',
          en: 'Create the client and server workspaces.',
        },
        tag: { fa: 'زیرساخت', en: 'Setup' },
        priority: 'low',
        due: { fa: '۲۱ آذر', en: 'Dec 12' },
        createdAt: '2026-12-02T14:00:00.000Z',
        assignees: [teamMembers[0]],
      },
    ],
  },
]
