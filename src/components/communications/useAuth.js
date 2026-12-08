// No replacement login or identity system. Authentication belongs to the host app.
import {useCommunications} from '@/components/communications/CommunicationsProvider';
export function useAuth(){const {user,onAuthorize,logout,identity}=useCommunications();return {user,onAuthorize,logout,canonicalUserId:identity?.canonical_user_id};}