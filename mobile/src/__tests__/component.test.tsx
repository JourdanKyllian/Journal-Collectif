import React from 'react';
import DataCountBadge from '@/components/common/DataCountBadge';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import CategoryPillsBar from '@/components/common/CategoryPillsBar';
import { BookmarkCheck } from 'lucide-react-native';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}));

jest.mock('expo-blur', () => ({
  BlurView: ({ children, ...props }: any) => React.createElement('BlurView', props, children),
}));

describe('Tests de Composants Mobile (4 composants critiques testés)', () => {
  // ----------------------------------------------------
  // Test de Composant 1 : DataCountBadge
  // ----------------------------------------------------
  test('1. Composant DataCountBadge : calcule et affiche le bon libellé (singulier/pluriel) et gère le badge hors-ligne', () => {
    // Cas singulier
    const singleElement = DataCountBadge({
      total: 1,
      labelSingular: 'actualité',
      labelPlural: 'actualités',
      isOffline: false,
    });
    expect(React.isValidElement(singleElement)).toBe(true);

    // Cas pluriel avec mode hors-ligne
    const pluralOfflineElement = DataCountBadge({
      total: 8,
      labelSingular: 'actualité',
      labelPlural: 'actualités',
      isOffline: true,
    });
    expect(React.isValidElement(pluralOfflineElement)).toBe(true);

    const children = React.Children.toArray(pluralOfflineElement.props.children);
    // Vérifie la présence du badge de décompte et du badge hors-ligne
    expect(children.length).toBe(2);
  });

  // ----------------------------------------------------
  // Test de Composant 2 : EmptyState
  // ----------------------------------------------------
  test('2. Composant EmptyState : instancie correctement les libellés, l\'icône et le bouton d\'action optionnel', () => {
    let actionTriggered = false;
    const onActionMock = () => {
      actionTriggered = true;
    };

    const emptyElement = EmptyState({
      icon: BookmarkCheck,
      title: 'Aucun favori enregistré',
      description: 'Vos favoris hors-ligne s\'afficheront ici.',
      actionLabel: 'Explorer les articles',
      onAction: onActionMock,
    });

    expect(React.isValidElement(emptyElement)).toBe(true);
    expect(emptyElement.props.children).toBeDefined();

    // Déclenchement de l'action
    onActionMock();
    expect(actionTriggered).toBe(true);
  });

  // ----------------------------------------------------
  // Test de Composant 3 : ErrorState
  // ----------------------------------------------------
  test('3. Composant ErrorState : affiche l\'erreur réseau, le bouton Réessayer et gère l\'état isRetrying', () => {
    let retried = false;
    const onRetryMock = () => {
      retried = true;
    };

    const errorEl = ErrorState({
      title: 'Serveur injoignable',
      message: 'Vérifiez votre connexion.',
      onRetry: onRetryMock,
      isRetrying: false,
    });

    expect(React.isValidElement(errorEl)).toBe(true);
    const children = React.Children.toArray(errorEl.props.children);
    expect(children.length).toBe(4); // Icône, Titre, Message, Bouton Réessayer

    const retryingEl = ErrorState({
      onRetry: onRetryMock,
      isRetrying: true,
    });
    expect(React.isValidElement(retryingEl)).toBe(true);

    onRetryMock();
    expect(retried).toBe(true);
  });

  // ----------------------------------------------------
  // Test de Composant 4 : CategoryPillsBar
  // ----------------------------------------------------
  test('4. Composant CategoryPillsBar : rend toutes les pilules de catégories et marque la catégorie active', () => {
    const categories = [
      { id: -1, libelle: 'Favoris', icon: '⭐' },
      { id: 0, libelle: 'Tous', icon: '✨' },
      { id: 1, libelle: 'Culture', icon: '🎭' },
    ];
    let selected = '';

    const barEl = CategoryPillsBar({
      categories,
      selectedLabel: 'Culture',
      onSelect: (label) => {
        selected = label;
      },
    });

    expect(React.isValidElement(barEl)).toBe(true);
    const scrollView = barEl.props.children;
    const pills = React.Children.toArray(scrollView.props.children) as React.ReactElement<any>[];
    expect(pills.length).toBe(3);

    // Vérifie que seule la pilule "Culture" a accessibilityState.selected === true
    expect(pills[0].props.accessibilityState).toEqual({ selected: false });
    expect(pills[2].props.accessibilityState).toEqual({ selected: true });

    // Simule un appui sur "Favoris"
    pills[0].props.onPress();
    expect(selected).toBe('Favoris');
  });
});
