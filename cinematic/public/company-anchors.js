// Preserve bookmarks into the corporate page after moving it to /company/.
function retainCompanyAnchor() {
  if (['#observatory', '#manifesto', '#products'].includes(location.hash)) {
    location.replace('/company/' + location.search + location.hash);
  }
}
addEventListener('hashchange', retainCompanyAnchor);
retainCompanyAnchor();
