import { Alert as RNAlert, AlertButton, Platform } from 'react-native';

// Mesma assinatura do Alert.alert, mas funciona também no navegador.
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    if (Platform.OS !== 'web') return RNAlert.alert(title, message, buttons);
    const text = message ? `${title}\n\n${message}` : title;
    if (!buttons || buttons.length <= 1) {
      window.alert(text);
      buttons?.[0]?.onPress?.();
      return;
    }
    if (window.confirm(text)) buttons.find((b) => b.style !== 'cancel')?.onPress?.();
    else buttons.find((b) => b.style === 'cancel')?.onPress?.();
  },
};
