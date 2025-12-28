import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Easing,
  Keyboard,
} from "react-native";
import { Send, ChevronDown, ChevronUp, Sparkles, MessageSquare } from "lucide-react-native";
import { useChat } from "@/providers/ChatProvider";
import { ChatMessage } from "@/types/chat";

// Command suggestions for the user
const COMMANDS = [
  { label: "Boop All", command: "boop all" },
  { label: "Rain Flies", command: "rain flies" },
  { label: "Party Mode", command: "party mode" },
  { label: "Zen Mode", command: "zen mode" },
  { label: "Dance", command: "dance" },
  { label: "Feed Frenzy", command: "feed frenzy" },
];

interface ChatOverlayProps {
  style?: object;
}

export default function ChatOverlay({ style }: ChatOverlayProps) {
  const { messages, sendMessage } = useChat();
  const [inputText, setInputText] = useState("");
  const [isExpanded, setIsExpanded] = useState(true);
  const flatListRef = useRef<FlatList>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Animate in on mount
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (flatListRef.current && messages.length > 0 && isExpanded) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, isExpanded]);

  const handleSend = useCallback(() => {
    if (inputText.trim()) {
      sendMessage(inputText.trim());
      setInputText("");
      // Dismiss keyboard on mobile if desired, or keep it open for chatting
      // Keyboard.dismiss();
    }
  }, [inputText, sendMessage]);

  const handleCommandPress = useCallback((command: string) => {
    sendMessage(command);
  }, [sendMessage]);

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => (
    <View style={styles.messageContainer}>
      <Text style={[styles.messageUsername, { color: item.color }]}>
        {item.username}:
      </Text>
      <Text style={styles.messageText}>{item.text}</Text>
    </View>
  );

  if (!isExpanded) {
    return (
      <Animated.View style={[styles.collapsedContainer, { opacity: fadeAnim }, style]}>
        <TouchableOpacity style={styles.expandButton} onPress={toggleExpand}>
          <MessageSquare size={20} color="#FFF" />
          <Text style={styles.expandText}>Chat</Text>
          <ChevronUp size={16} color="#FFF" />
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      style={[styles.container, style]}
    >
      <Animated.View style={[styles.contentContainer, { opacity: fadeAnim }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Live Chat</Text>
          <TouchableOpacity onPress={toggleExpand} style={styles.minimizeButton}>
            <ChevronDown size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        />

        {/* Command Chips */}
        <View style={styles.commandsContainer}>
          <FlatList
            data={COMMANDS}
            horizontal
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.commandChip}
                onPress={() => handleCommandPress(item.command)}
              >
                <Sparkles size={12} color="#FFD700" style={styles.commandIcon} />
                <Text style={styles.commandText}>{item.label}</Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.label}
          />
        </View>

        {/* Input Area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type a message or command..."
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              !inputText.trim() && styles.sendButtonDisabled,
            ]}
            onPress={handleSend}
            disabled={!inputText.trim()}
          >
            <Send size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    maxWidth: 400, // Limit width on tablets/desktop
    width: "100%",
    alignSelf: "center",
    marginBottom: 20,
    justifyContent: "flex-end", // Align content to bottom
  },
  collapsedContainer: {
    position: "absolute",
    bottom: 20,
    left: 20,
  },
  expandButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  expandText: {
    color: "#FFF",
    fontWeight: "bold",
    marginHorizontal: 8,
  },
  contentContainer: {
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    overflow: "hidden",
    maxHeight: 300, // Limit height of chat window
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },
  headerTitle: {
    color: "#FFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  minimizeButton: {
    padding: 4,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 12,
  },
  messageContainer: {
    flexDirection: "row",
    marginBottom: 6,
    flexWrap: "wrap",
  },
  messageUsername: {
    fontWeight: "bold",
    marginRight: 6,
    fontSize: 14,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  messageText: {
    color: "#FFF",
    fontSize: 14,
    flex: 1,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  commandsContainer: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  commandChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  commandIcon: {
    marginRight: 4,
  },
  commandText: {
    color: "#E0E0E0",
    fontSize: 12,
    fontWeight: "600",
  },
  inputContainer: {
    flexDirection: "row",
    padding: 8,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    alignItems: "center",
  },
  input: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    color: "#FFF",
    fontSize: 14,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#4A90E2",
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "rgba(74, 144, 226, 0.5)",
    opacity: 0.7,
  },
});
