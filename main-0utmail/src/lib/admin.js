export const ADMIN_EMAILS = [
  'a_belmehnouf@estin.dz',
  'untitledmaster01@gmail.com',
  'untitledmaster16@gmail.com'
].map(email => email.toLowerCase());

export const isAdminEmail = (email = '') => {
  return ADMIN_EMAILS.includes(email.toLowerCase());
};
