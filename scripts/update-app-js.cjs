const fs = require('fs');
const path = require('path');

const filePath = path.resolve(__dirname, '../js/app.js');
let content = fs.readFileSync(filePath, 'utf8');

// Normalize line endings to \n for matching, then we can write
const isCRLF = content.includes('\r\n');
let code = content.replace(/\r\n/g, '\n');

// 1. setupRoleSelector
const oldSetup = `  setupRoleSelector(role) {
    const roleSelector = document.getElementById("role-selector");
    if (!roleSelector) return;
    const normRole = normalizeRole(role);

    if (this.identityRole === "ADMIN" && normRole === "ADMIN") {
      roleSelector.style.display = "";
      roleSelector.disabled = false;
      roleSelector.title = "Switch role (internal QA only)";
      roleSelector.value = normRole;
      return;
    }

    // Client and Kiosk portals have NO role switcher at all
    roleSelector.style.setProperty("display", "none", "important");
    roleSelector.style.setProperty("visibility", "hidden", "important");
    roleSelector.disabled = true;
    roleSelector.remove();
  },`;

const newSetup = `  setupRoleSelector(role) {
    const roleSelector = document.getElementById("role-selector");
    if (!roleSelector) return;
    const normRole = normalizeRole(role);

    // ONLY an authenticated Admin can see and use the role switcher
    if (this.identityRole === "ADMIN") {
      roleSelector.style.display = "inline-block";
      roleSelector.style.removeProperty("visibility");
      roleSelector.disabled = false;
      roleSelector.title = "Switch portal view";
      roleSelector.value = normRole;
      return;
    }

    // For all non-admins (Clients, Kiosk agents), role switcher is strictly removed
    roleSelector.style.setProperty("display", "none", "important");
    roleSelector.style.setProperty("visibility", "hidden", "important");
    roleSelector.disabled = true;
    roleSelector.remove();
  },`;

if (code.includes(oldSetup)) {
  code = code.replace(oldSetup, newSetup);
  console.log('setupRoleSelector successfully replaced!');
} else {
  console.log('setupRoleSelector not found');
}

// 2. switchRole
const oldSwitch = `    if (this.identityRole !== "ADMIN" && normRole !== this.authRole) {
      const roleSelector = document.getElementById("role-selector");
      if (roleSelector) roleSelector.remove();
      this.showToast("Not authorized to switch portal view", "danger");
      return;
    }
    if (normRole !== "ADMIN") {
      const roleSelector = document.getElementById("role-selector");
      if (roleSelector) roleSelector.remove();
    }`;

const newSwitch = `    if (this.identityRole !== "ADMIN") {
      const roleSelector = document.getElementById("role-selector");
      if (roleSelector) roleSelector.remove();
      if (normRole !== this.authRole) {
        this.showToast("Not authorized to switch portal view", "danger");
        return;
      }
    } else {
      const roleSelector = document.getElementById("role-selector");
      if (roleSelector) {
        roleSelector.style.display = "inline-block";
        roleSelector.value = normRole;
      }
    }`;

if (code.includes(oldSwitch)) {
  code = code.replace(oldSwitch, newSwitch);
  console.log('switchRole successfully replaced!');
} else {
  console.log('switchRole not found');
}

// 3. renderTopNav
const oldNav = `    const kioskViewLink = this.activeRole === "ADMIN"
      ? \`<button onclick="FinfitApp.switchRole('AGENT')" class="op-nl" style="margin-left:auto">Kiosk View</button>\`
      : "";
    const settingsLink = this.activeRole === "AGENT"
      ? \`<button onclick="FinfitApp.openUserProfileModal()" class="op-nl" style="\${this.activeRole === 'ADMIN' ? '' : 'margin-left:auto'}">Settings</button>\`
      : "";
    const logoutLink = \`<button onclick="FinfitApp.handleLogout()" class="op-nl" style="\${(!kioskViewLink && !settingsLink) ? 'margin-left:auto' : ''}">Logout</button>\`;

    navContainer.innerHTML = itemsHtml + kioskViewLink + settingsLink + logoutLink;`;

const newNav = `    const kioskViewLink = (this.identityRole === "ADMIN" && this.activeRole === "ADMIN")
      ? \`<button onclick="FinfitApp.switchRole('AGENT')" class="op-nl" style="margin-left:auto;background:rgba(255,255,255,0.12);border-radius:6px;padding:4px 10px;font-weight:600;"><i class="fa-solid fa-desktop" style="margin-right:5px"></i>Kiosk Panel</button>\`
      : (this.identityRole === "ADMIN" && this.activeRole !== "ADMIN")
      ? \`<button onclick="FinfitApp.switchRole('ADMIN')" class="op-nl" style="margin-left:auto;background:rgba(245,158,11,0.25);border:1px solid rgba(245,158,11,0.5);border-radius:6px;padding:4px 10px;font-weight:700;color:#FDE68A;"><i class="fa-solid fa-shield-halved" style="margin-right:5px"></i>Admin Panel</button>\`
      : "";
    const settingsLink = this.activeRole === "AGENT"
      ? \`<button onclick="FinfitApp.openUserProfileModal()" class="op-nl" style="\${(this.identityRole === 'ADMIN' || this.activeRole === 'ADMIN') ? '' : 'margin-left:auto'}">Settings</button>\`
      : "";
    const logoutLink = \`<button onclick="FinfitApp.handleLogout()" class="op-nl" style="\${(!kioskViewLink && !settingsLink) ? 'margin-left:auto' : ''}">Logout</button>\`;

    navContainer.innerHTML = itemsHtml + kioskViewLink + settingsLink + logoutLink;`;

if (code.includes(oldNav)) {
  code = code.replace(oldNav, newNav);
  console.log('renderTopNav successfully replaced!');
} else {
  console.log('renderTopNav not found');
}

if (isCRLF) code = code.replace(/\n/g, '\r\n');
fs.writeFileSync(filePath, code, 'utf8');
console.log('js/app.js updated successfully!');
