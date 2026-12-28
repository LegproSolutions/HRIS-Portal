import { ClientService } from './services/client.service';
const clientService = new ClientService();

async function main() {
  const schema = await clientService.getGeneratedForm('421c8989-0ef6-43fa-a30c-b7211faa0ebb');
  console.log('Generated Schema for ChildCare:', JSON.stringify(schema, null, 2));
}

main().catch(console.error);
