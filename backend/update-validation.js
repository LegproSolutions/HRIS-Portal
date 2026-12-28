const fs = require('fs');
let code = fs.readFileSync('e:/HRMIS/backend/src/services/client.service.ts', 'utf8');

const replacement = `  async createClient(data: any) {
    const org = await prisma.organization.findFirst();
    if (!org) throw new Error('No default organization found');

    const clientNameStr = (data.clientName || '').trim();
    if (!clientNameStr) throw new Error('Client Name is required.');
    if (clientNameStr.length < 2 || clientNameStr.length > 100 || !/^[A-Za-z\\s\\'-]+$/.test(clientNameStr) || /\\s{2,}/.test(clientNameStr)) {
      throw new Error('Please enter a valid client name.');
    }
    data.clientName = clientNameStr;

    const clientCodeStr = (data.clientCode || '').trim();
    if (!clientCodeStr) throw new Error('Client code is required');
    if (!/^[A-Za-z0-9_-]{3,15}$/.test(clientCodeStr)) {
      throw new Error('Please enter a valid Client ID.');
    }
    data.clientCode = clientCodeStr;

    if (!data.contactPerson?.trim()) throw new Error('Contact person is required');

    const contactNumberStr = (data.contactNumber || '').trim();
    if (!contactNumberStr) throw new Error('Contact number is required');
    if (!/^[6-9]\\d{9}$/.test(contactNumberStr)) {
      throw new Error('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
    }
    data.contactNumber = contactNumberStr;

    const emailStr = (data.email || '').trim();
    if (emailStr && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(emailStr)) {
      throw new Error('Please enter a valid email address.');
    }
    data.email = emailStr;

    if (data.gstNumber?.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(data.gstNumber)) {
      throw new Error('Please enter a valid 15-character GSTIN format (e.g. 27AABCC1234A1Z5)');
    }

    if (!data.industry || data.industry.trim() === '' || data.industry.trim() === 'Other') {
      throw new Error('Please select an industry.');
    }

    const addressStr = (data.address || '').trim();
    if (addressStr && (!/^[A-Za-z0-9\\s,.\\-/#]+$/.test(addressStr) || addressStr.length > 255)) {
      throw new Error('Please enter a valid address.');
    }
    data.address = addressStr;

    const existingCode = await prisma.client.findFirst({
      where: { clientCode: data.clientCode, organizationId: org.id }
    });
    if (existingCode) throw new Error('Client ID already exists.');`;

code = code.replace(/\s+async createClient\(data: any\) \{\s*const org = await prisma\.organization\.findFirst\(\);\s*if \(!org\) throw new Error\('No default organization found'\);/g, '\n' + replacement);

fs.writeFileSync('e:/HRMIS/backend/src/services/client.service.ts', code);
console.log('done');
