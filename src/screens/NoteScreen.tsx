import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

import GlobalHeader from '../components/GlobalHeader';
import { RootStackParamList } from '../../App';
import { useNoteStore, type Note } from '../store/noteStore';

const formatNoteDate = (value: unknown): string => {
  if (!value) return '';
  const date =
    typeof (value as { toDate?: () => Date })?.toDate === 'function'
      ? (value as { toDate: () => Date }).toDate()
      : new Date(value as string | number | Date);

  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString();
};

export default function NoteScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Zustand Store
  const notes = useNoteStore(state => state.notes);
  const loadNotes = useNoteStore(state => state.loadNotes);
  const addNote = useNoteStore(state => state.addNote);
  const updateNote = useNoteStore(state => state.updateNote);
  const deleteNote = useNoteStore(state => state.deleteNote);

  // Local States
  const [activeCategory, setActiveCategory] = useState<'all' | 'pinned'>('all');
  const [isPinned, setIsPinned] = useState(false);

  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [modalVisible, setModalVisible] = useState(false);
  const [viewVisible, setViewVisible] = useState(false);

  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Load Notes from Cloud Firestore
  useEffect(() => {
    loadNotes().catch(error => {
      console.error('Failed to load notes:', error);
      Alert.alert('Error', 'Unable to load notes.');
    });
  }, [loadNotes]);

  // Open Add Note Modal
  const openAddModal = () => {
    setTitle('');
    setDescription('');
    setIsPinned(false);
    setIsEditing(false);
    setModalVisible(true);
  };

  // Save or Update Note
  const handleSaveNote = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert(
        'Required Fields',
        'Please enter both title and description.',
      );
      return;
    }

    try {
      if (isEditing && selectedNote) {
        const updatedNote: Note = {
          ...selectedNote,
          title: title.trim(),
          description: description.trim(),
          isPinned,
        };

        await updateNote(updatedNote);
        setSelectedNote(updatedNote);
      } else {
        await addNote({
          title: title.trim(),
          description: description.trim(),
          isPinned,
        });
      }

      setModalVisible(false);
    } catch (error) {
      console.error('Failed to save note:', error);
      Alert.alert('Error', 'Unable to save note.');
    }
  };

  // Open Full Note
  const openNote = (note: Note) => {
    setSelectedNote(note);
    setViewVisible(true);
  };

  // Edit Note
  const handleEditNote = () => {
    if (!selectedNote) return;

    setTitle(selectedNote.title);
    setDescription(selectedNote.description);
    setIsPinned(selectedNote.isPinned);

    setIsEditing(true);
    setViewVisible(false);
    setModalVisible(true);
  };

  // Delete Note
  const handleDeleteNote = (id: string) => {
    Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteNote(id);

            setSelectedNote(null);
            setViewVisible(false);
          } catch (error) {
            console.error('Failed to delete note:', error);
            Alert.alert('Error', 'Unable to delete note.');
          }
        },
      },
    ]);
  };

  // Filter and Sort Notes
  const filteredNotes = notes
    .filter(note => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        note.title.toLowerCase().includes(searchText) ||
        note.description.toLowerCase().includes(searchText);

      const matchesCategory = activeCategory === 'all' || note.isPinned;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));

  // Render Note Card
  const renderNote = ({ item }: { item: Note }) => (
    <TouchableOpacity
      style={styles.noteCard}
      activeOpacity={0.8}
      onPress={() => openNote(item)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>

        {item.isPinned && (
          <FontAwesome name="thumb-tack" size={15} color="#2563EB" />
        )}
      </View>

      <Text style={styles.cardDescription} numberOfLines={4}>
        {item.description}
      </Text>

      <View style={styles.dateContainer}>
        <FontAwesome name="calendar" size={12} color="#888888" />

        <Text style={styles.noteDate}>{formatNoteDate(item.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <GlobalHeader
        screenTitle="Notes"
        onProfilePress={() => navigation.navigate('Profile')}
      />

      <View style={styles.body}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <FontAwesome name="search" size={17} color="#888888" />

          <TextInput
            style={styles.searchInput}
            placeholder="Search by title or description..."
            placeholderTextColor="#888888"
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <FontAwesome name="times-circle" size={17} color="#888888" />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Buttons */}
        <View style={styles.categoryContainer}>
          <TouchableOpacity
            style={[
              styles.categoryButton,
              activeCategory === 'all' && styles.activeCategoryButton,
            ]}
            onPress={() => setActiveCategory('all')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.categoryText,
                activeCategory === 'all' && styles.activeCategoryText,
              ]}
            >
              All Notes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.categoryButton,
              activeCategory === 'pinned' && styles.activeCategoryButton,
            ]}
            onPress={() => setActiveCategory('pinned')}
            activeOpacity={0.8}
          >
            <FontAwesome
              name="thumb-tack"
              size={14}
              color={activeCategory === 'pinned' ? '#FFFFFF' : '#555555'}
            />

            <Text
              style={[
                styles.categoryText,
                activeCategory === 'pinned' && styles.activeCategoryText,
              ]}
            >
              Pinned
            </Text>
          </TouchableOpacity>
        </View>

        {/* Notes Grid */}
        <FlatList
          data={filteredNotes}
          renderItem={renderNote}
          keyExtractor={item => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.notesContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {activeCategory === 'pinned'
                ? 'No pinned notes yet.'
                : search.trim()
                ? 'No matching notes found.'
                : 'No notes yet. Add your first note!'}
            </Text>
          }
        />

        {/* Add Note Button */}
        <TouchableOpacity
          style={styles.addButton}
          activeOpacity={0.8}
          onPress={openAddModal}
        >
          <FontAwesome name="plus" size={15} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Add Note</Text>
        </TouchableOpacity>
      </View>

      {/* Add / Edit Note Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isEditing ? 'Edit Note' : 'Add New Note'}
              </Text>

              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <FontAwesome name="times" size={22} color="#555555" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Title</Text>

            <TextInput
              style={styles.titleInput}
              placeholder="Enter note title"
              placeholderTextColor="#999999"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.inputLabel}>Description</Text>

            <TextInput
              style={styles.descriptionInput}
              placeholder="Write your description here..."
              placeholderTextColor="#999999"
              multiline
              scrollEnabled
              textAlignVertical="top"
              value={description}
              onChangeText={setDescription}
            />

            <TouchableOpacity
              style={styles.pinOption}
              onPress={() => setIsPinned(previous => !previous)}
              activeOpacity={0.7}
            >
              <FontAwesome
                name="thumb-tack"
                size={17}
                color={isPinned ? '#2563EB' : '#777777'}
              />

              <Text style={styles.pinOptionText}>
                {isPinned ? 'Pinned Note' : 'Pin this note'}
              </Text>

              <FontAwesome
                name={isPinned ? 'check-square' : 'square-o'}
                size={19}
                color={isPinned ? '#2563EB' : '#777777'}
              />
            </TouchableOpacity>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveNote}
              >
                <Text style={styles.saveText}>
                  {isEditing ? 'Update Note' : 'Save Note'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Note Details Modal */}
      <Modal
        visible={viewVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setViewVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.viewModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Note Details</Text>

              <TouchableOpacity onPress={() => setViewVisible(false)}>
                <FontAwesome name="times" size={22} color="#555555" />
              </TouchableOpacity>
            </View>

            {selectedNote && (
              <>
                <ScrollView
                  style={styles.noteDetailsScroll}
                  showsVerticalScrollIndicator
                >
                  <View style={styles.detailsTitleRow}>
                    <Text style={styles.fullTitle}>{selectedNote.title}</Text>

                    {selectedNote.isPinned && (
                      <FontAwesome
                        name="thumb-tack"
                        size={17}
                        color="#2563EB"
                      />
                    )}
                  </View>

                  <View style={styles.detailsDateContainer}>
                    <FontAwesome name="calendar" size={13} color="#888888" />

                    <Text style={styles.noteDate}>
                      {formatNoteDate(selectedNote.createdAt)}
                    </Text>
                  </View>

                  <Text style={styles.fullDescription}>
                    {selectedNote.description}
                  </Text>
                </ScrollView>

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteNote(selectedNote.id)}
                  >
                    <FontAwesome name="trash-o" size={15} color="#FFFFFF" />
                    <Text style={styles.saveText}> Delete</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleEditNote}
                  >
                    <FontAwesome name="pencil" size={14} color="#FFFFFF" />
                    <Text style={styles.saveText}> Edit Note</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F8FF',
  },

  body: {
    flex: 1,
    paddingHorizontal: 20,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 48,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#DDDDDD',
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#000000',
    marginLeft: 10,
  },

  categoryContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
    marginBottom: 5,
  },

  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 17,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
  },

  activeCategoryButton: {
    backgroundColor: '#03791C',
  },

  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555555',
  },

  activeCategoryText: {
    color: '#FFFFFF',
  },

  notesContainer: {
    paddingTop: 18,
    paddingBottom: 90,
  },

  columnWrapper: {
    justifyContent: 'space-between',
  },

  noteCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    marginHorizontal: 5,
    minHeight: 155,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    elevation: 2,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },

  cardTitle: {
    flex: 1,
    color: '#222222',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  cardDescription: {
    color: '#555555',
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },

  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    gap: 6,
  },

  noteDate: {
    fontSize: 11,
    color: '#888888',
  },

  emptyText: {
    textAlign: 'center',
    color: '#888888',
    fontSize: 15,
    marginTop: 50,
  },

  addButton: {
    position: 'absolute',
    bottom: 22,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#03791C',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 10,
    elevation: 5,
    gap: 9,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },

  modalContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
  },

  viewModal: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 16,
    maxHeight: '80%',
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111111',
  },

  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333333',
    marginTop: 12,
    marginBottom: 8,
  },

  titleInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#000000',
  },

  descriptionInput: {
    height: 150,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#000000',
  },

  pinOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    marginTop: 15,
    backgroundColor: '#F0F4FF',
    borderRadius: 8,
  },

  pinOptionText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },

  noteDetailsScroll: {
    flexGrow: 0,
    marginBottom: 5,
  },

  detailsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  fullTitle: {
    flex: 1,
    fontSize: 23,
    fontWeight: 'bold',
    color: '#111111',
    marginBottom: 10,
  },

  detailsDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 18,
  },

  fullDescription: {
    fontSize: 16,
    lineHeight: 25,
    color: '#444444',
    marginBottom: 20,
  },

  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
  },

  cancelButton: {
    backgroundColor: '#E5E7EB',
    paddingVertical: 12,
    paddingHorizontal: 17,
    borderRadius: 8,
  },

  cancelText: {
    color: '#333333',
    fontWeight: '600',
  },

  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#03791C',
    paddingVertical: 12,
    paddingHorizontal: 17,
    borderRadius: 8,
  },

  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D9534F',
    paddingVertical: 12,
    paddingHorizontal: 17,
    borderRadius: 8,
  },

  saveText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
