/** Shared realistic content for Sidebar documentation and the Code playground. */
export function createSidebarDemoGroups<T>(icon: (name: string) => T) {
  const item = (value: string, label: string, name: string) => ({ value, label, icon: icon(name) });
  const children = ['All projects', 'In progress', 'Completed', 'Archived'].map((label, i) => ({
    value: 'project-' + i,
    label,
    icon: null,
  }));
  return [
    {
      label: 'Dashboard',
      items: [
        item('0', 'Overview', 'house'),
        { ...item('1', 'Projects', 'folders'), children },
        item('2', 'Reports', 'chart-bar'),
        item('3', 'Team', 'users'),
      ],
    },
    {
      label: 'Support',
      items: [
        item('support-0', 'Settings', 'gear'),
        item('support-1', 'Help center', 'question'),
        item('support-2', 'Feedback', 'chat-circle'),
      ],
    },
  ];
}
