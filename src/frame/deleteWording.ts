// Fixed wording for "Delete my account" and its confirmation. Not props on purpose: every app and every screen that
// offers deletion shows exactly the same words.
export const DELETE_WORDING = {
  deleteLabel: 'Delete my account',
  deleteHint: 'Permanently delete your account and everything saved with it. This cannot be undone.',
  confirmTitle: 'Delete your account?',
  confirmDescription: 'This permanently deletes your account and everything saved with it. It cannot be undone.',
  confirmLabel: 'Delete my account',
  busyLabel: 'Deleting…',
  cancelLabel: 'Cancel',
};

// Wording for an app whose people can own a company (optional; apps without companies never call this and keep the fixed
// words above). The owner's delete removes the company too, and says how many other team members lose access.
export function ownerDeleteWording(companyName: string, otherMembers: number) {
  const team =
    otherMembers === 0
      ? ''
      : otherMembers === 1
        ? ' 1 other team member will lose access.'
        : ` ${otherMembers} other team members will lose access.`;
  return {
    deleteHint: `Permanently delete your account and your company, ${companyName}, with all its data, and cancel its subscription.${team} This cannot be undone.`,
    confirmDescription: `You own ${companyName}. Deleting your account permanently deletes the company and all of its data, cancels its subscription and removes access for the whole team.${team} It cannot be undone.`,
  };
}
