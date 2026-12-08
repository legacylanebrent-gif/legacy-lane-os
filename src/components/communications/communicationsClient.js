// invoke is your EXISTING authenticated local backend proxy, never the partner gateway.
export function createCommunicationsClient(invoke) {
  const call = async (operation, payload = {}) => {
    const response = await invoke(operation, payload);
    const envelope = response?.data ?? response;
    if (envelope?.ok === false) throw Object.assign(new Error(envelope.error?.message || 'Communications unavailable'), { code: envelope.error?.code });
    return envelope?.data ?? envelope;
  };
  return { call, config: () => call('config_get'), bootstrap: () => call('communications_bootstrap'), 
    listConversations: p => call('conversations_list', p), getConversation: id => call('conversations_get', {conversation_id:id}),
    listMessages: p => call('messages_list',p), sendMessage: p => call('messages_send',p),
    markConversationRead: id => call('conversations_read',{conversation_id:id}),
    listNotifications: p => call('notifications_list',p), readNotification: id => call('notifications_read',{notification_id:id}),
    readAllNotifications: () => call('notifications_read_all'), dismissNotification: id => call('notifications_dismiss',{notification_id:id}),
    getPreferences: () => call('preferences_get'), updatePreferences: p => call('preferences_update',p),
    resolveLink: id => call('links_resolve',{notification_id:id}), attachments: id => call('attachments_authorize',{message_id:id}) };
}
export const appLabel = key => ({houszu:'Houszu',estatesalen:'EstateSaleN',atlas:'Houszu Atlas',openhouszu:'OpenHouszu',investmenthouszu:'InvestmentHouszu'}[key] || key || 'Houszu');