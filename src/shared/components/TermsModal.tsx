import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { colors, typography, spacing, radius, elevation } from '../../styles/theme';

type Tab = 'terms' | 'privacy';

type Props = {
  visible: boolean;
  onClose: () => void;
};

const TERMS_CONTENT = `Last updated: April 2026

Grupo-18-IS2-1C26 ("we", "us") operates Bazaar, a marketplace platform available in Argentina. By creating an account you agree to these Terms of Service.

1. WHO CAN USE BAZAAR

To register you must:
• Be 18 years of age or older, or be an emancipated minor with legal capacity to enter contracts under Argentine law (Código Civil y Comercial de la Nación, Art. 26).
• Reside in Argentina.
• Have a valid email address and provide accurate personal information.

Accounts created by people who do not meet these requirements may be suspended without notice.

2. YOUR ACCOUNT

You are responsible for:
• Keeping your password and credentials secure.
• All activity that occurs under your account.
• Providing truthful and up-to-date information, including your real name and identity document (DNI or passport).

You may hold only one account. Bazaar reserves the right to merge or close duplicate accounts.

3. BUYING AND SELLING

Bazaar is a marketplace — Grupo-18-IS2-1C26 connects buyers and sellers but is not a party to any transaction between users.

As a user you agree to:
• List only items you own and have the right to sell.
• Describe items accurately and not mislead buyers.
• Complete transactions you agree to in good faith.

Payments are processed securely by Stripe. Bazaar does not store your card details.

4. PROHIBITED CONDUCT

You must not:
• List or sell illegal items or services.
• Impersonate another person or entity.
• Use the platform to commit fraud.
• Attempt to bypass our security measures.

Violations may result in immediate account suspension and, where required by law, reporting to Argentine authorities.

5. LIMITATION OF LIABILITY

To the maximum extent permitted by Argentine law, Grupo-18-IS2-1C26 is not liable for losses arising from transactions between users, inaccurate listings, or payment disputes handled by Stripe.

6. CHANGES TO THESE TERMS

We may update these Terms at any time. Continued use of Bazaar after changes are published constitutes acceptance of the new Terms.

7. GOVERNING LAW

These Terms are governed by the laws of the Argentine Republic. Any disputes shall be submitted to the courts of the City of Buenos Aires.`;

const PRIVACY_CONTENT = `Last updated: April 2026

Grupo-18-IS2-1C26 is committed to protecting your personal data in accordance with Argentine Personal Data Protection Law No. 25.326 (Ley de Protección de Datos Personales).

1. WHAT WE COLLECT

When you use Bazaar we collect:
• Identity: full name, DNI or passport number.
• Contact: email address, phone number, location (city/province).
• Profile: photo you choose to upload.
• Account: username, encrypted password.
• Payments: handled entirely by Stripe — we never store your card number or banking details.
• Usage: device type, app activity logs for fraud detection.

2. WHY WE COLLECT IT

• To verify your identity as a buyer or seller and prevent fraud.
• To operate and improve the Bazaar marketplace.
• To process transactions through Stripe.
• To contact you about your account or purchases.
• To comply with legal obligations under Argentine law.

Your DNI or passport number is used solely for identity verification. It is encrypted at rest and never shared with other users.

3. WHO WE SHARE IT WITH

We do not sell your personal data. We may share it with:
• Stripe Inc. — to process payments securely.
• Argentine public authorities — when required by law or court order.
• Service providers — hosting and analytics partners bound by confidentiality agreements.

4. HOW LONG WE KEEP IT

We retain your data for as long as your account is active, plus the period required by Argentine tax and commercial law (generally 10 years for transaction records).

5. YOUR RIGHTS

Under Law 25.326 you have the right to:
• Access the personal data we hold about you.
• Correct inaccurate data.
• Request deletion of your data (subject to legal retention requirements).
• Withdraw consent where processing is consent-based.

To exercise these rights, contact us at privacy@bazaar.com.ar. We will respond within 5 business days.

6. SECURITY

We use industry-standard encryption (TLS in transit, AES-256 at rest) to protect your data. In the event of a data breach we will notify affected users and the AAIP (Agencia de Acceso a la Información Pública) as required by law.

7. CHANGES TO THIS POLICY

We may update this Privacy Policy at any time. We will notify you of significant changes via email or an in-app notice.`;

export const TermsModal = ({ visible, onClose }: Props) => {
  const [activeTab, setActiveTab] = useState<Tab>('terms');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <View style={styles.sheet}>
        <View style={styles.handle} />

        {/* Tabs */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'terms' && styles.tabActive]}
            onPress={() => setActiveTab('terms')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === 'terms' && styles.tabTextActive]}>
              Terms of Service
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'privacy' && styles.tabActive]}
            onPress={() => setActiveTab('privacy')}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, activeTab === 'privacy' && styles.tabTextActive]}>
              Privacy Policy
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.body}>
            {activeTab === 'terms' ? TERMS_CONTENT : PRIVACY_CONTENT}
          </Text>
        </ScrollView>

        {/* Close */}
        <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.85}>
          <Text style={styles.closeText}>Close</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xl,
    maxHeight: '80%',
    ...elevation.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.outlineVariant,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    marginBottom: spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    ...typography.labelMd,
    color: colors.textHint,
  },
  tabTextActive: {
    color: colors.primary,
  },

  // Body
  scroll: {
    marginBottom: spacing.lg,
  },
  body: {
    ...typography.bodySm,
    color: colors.textVariant,
    lineHeight: 22,
  },

  // Close button
  closeButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  closeText: {
    ...typography.labelMd,
    color: colors.onPrimary,
  },
});
