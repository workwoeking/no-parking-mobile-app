import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { VEHICLE_TYPES } from '../constants/vehicleOptions';
import { deleteVehicle, getVehicles } from '../services/vehicleService';
import { Vehicle, VehicleType } from '../types/vehicle';
import { colors, radius, spacing } from '../theme/theme';
import { AppIcon } from '../components/AppIcon';
import { showAppDialog } from '../components/AppDialog';
import { VehicleCard } from '../components/VehicleCard';
import { RootStackParamList } from '../navigation/types';

export default function VehiclesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<'All' | VehicleType>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVehicles = useCallback(
    async (query: string, isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);
        const list = await getVehicles(query);
        setVehicles(list);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to load vehicles.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      loadVehicles(searchQuery);
    }, [loadVehicles, searchQuery]),
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadVehicles(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, loadVehicles]);

  const handleDelete = (vehicle: Vehicle) => {
    showAppDialog({
      title: 'Delete Vehicle?',
      message: `Are you sure you want to remove ${vehicle.vehicle_number} (${vehicle.owner_name})?`,
      variant: 'error',
      icon: 'trash',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteVehicle(vehicle.id);
              setVehicles(prev => prev.filter(v => v.id !== vehicle.id));
            } catch (err) {
              showAppDialog({
                title: 'Delete Failed',
                message:
                  err instanceof Error
                    ? err.message
                    : 'Unable to delete vehicle.',
                variant: 'error',
              });
            }
          },
        },
      ],
    });
  };

  const filteredVehicles = useMemo(() => {
    if (selectedType === 'All') {
      return vehicles;
    }
    return vehicles.filter(v => v.vehicle_type === selectedType);
  }, [vehicles, selectedType]);

  return (
    <View style={styles.container}>
      {/* Search Bar + Add Button */}
      <View style={styles.searchBarRow}>
        <View style={styles.searchInputBox}>
          <AppIcon name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search plate, owner name, or mobile..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <AppIcon name="x" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('VehicleForm')}
        >
          <AppIcon name="plus" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Vehicle Category Filter Chips */}
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {(['All', ...VEHICLE_TYPES] as const).map(type => {
            const active = selectedType === type;
            return (
              <TouchableOpacity
                key={type}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedType(type)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => loadVehicles(searchQuery)}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && vehicles.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.centerText}>Loading registered vehicles...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredVehicles}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadVehicles(searchQuery, true)}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <VehicleCard
              vehicle={item}
              onPress={() =>
                navigation.navigate('VehicleDetails', {
                  vehicleId: item.id,
                  initialVehicle: item,
                })
              }
              onPressQr={() =>
                navigation.navigate('VehicleQr', { vehicle: item })
              }
              onPressEdit={() =>
                navigation.navigate('VehicleForm', { vehicle: item })
              }
              onPressDelete={() => handleDelete(item)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <AppIcon name="car" size={38} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>
                {searchQuery.trim()
                  ? 'No Matching Vehicles'
                  : 'No Vehicles Registered'}
              </Text>
              <Text style={styles.emptySub}>
                {searchQuery.trim()
                  ? 'Try searching with a different vehicle number, owner name, or mobile number.'
                  : 'Tap the + button above to register your first vehicle.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterWrap: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.dangerLight,
    margin: spacing.lg,
    marginBottom: 0,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    flex: 1,
  },
  retryText: {
    color: colors.danger,
    fontWeight: '800',
    fontSize: 13,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  centerText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
  },
  emptySub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
});
