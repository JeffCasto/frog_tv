import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View, Dimensions } from "react-native";
import { Frog as FrogType } from "@/types/terrarium";
import { useFrogTerrarium } from "@/providers/FrogTerrariumProvider";

interface FrogProps {
  frog: FrogType;
  index: number;
}

const MOOD_EMOJIS: { [key in FrogType["mood"]]: string } = {
  happy: "😊",
  sleepy: "😴",
  excited: "🤩",
  surprised: "😮",
  hungry: "😋",
  content: "🐸",
};

const SCREEN_HEIGHT = Dimensions.get("window").height;

export function Frog({ frog, index }: FrogProps) {
  const { flies, eatFly } = useFrogTerrarium();

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const positionAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const boopAnim = useRef(new Animated.Value(1)).current;

  // Tongue animation state
  const tongueAnim = useRef(new Animated.Value(0)).current;
  const [tongueTarget, setTongueTarget] = useState<{ angle: string; length: number } | null>(null);
  const isEatingRef = useRef(false);

  // Boop animation
  useEffect(() => {
    if (frog.lastBoopTime) {
      Animated.sequence([
        Animated.timing(boopAnim, {
          toValue: 1.3,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(boopAnim, {
          toValue: 1,
          friction: 4,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [frog.lastBoopTime, boopAnim]);

  // Breathing animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [scaleAnim]);

  // Mood-based wiggle
  useEffect(() => {
    const wiggle = () => {
      Animated.sequence([
        Animated.timing(positionAnim, { toValue: { x: 2, y: -2 }, duration: 100, useNativeDriver: true }),
        Animated.timing(positionAnim, { toValue: { x: -2, y: 2 }, duration: 100, useNativeDriver: true }),
        Animated.timing(positionAnim, { toValue: { x: 0, y: 0 }, duration: 100, useNativeDriver: true }),
      ]).start();
    };

    if (frog.mood === "excited" || frog.mood === "happy") {
      const interval = setInterval(wiggle, 2000 + Math.random() * 1000);
      return () => clearInterval(interval);
    }
  }, [frog.mood, positionAnim]);

  // Fly catching logic
  useEffect(() => {
    if (isEatingRef.current || flies.length === 0) return;

    // Approximate frog screen position
    // X: CouchSpot left (index * 100 + 20) + half width (40)
    const frogX = index * 100 + 60;
    // Y: ScreenHeight - CouchArea bottom (100) - CouchSpot bottom (0) + CouchSpot height (100) - Frog bottom (20) - Half Body (15)
    // Actually Frog is bottom: 20 inside CouchSpot (height 100).
    // CouchArea bottom is 100. CouchSpot is relative to CouchArea (bottom 0 if aligned bottom? No, likely top aligned or filling).
    // Let's assume Frog Center Y is roughly SCREEN_HEIGHT - 150.
    const frogY = SCREEN_HEIGHT - 150;

    // Find closest fly
    const catchableFly = flies.find((fly) => {
      if (fly.isEaten) return false;
      const dx = fly.position.x - frogX;
      const dy = fly.position.y - frogY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      return dist < 180; // Catch range
    });

    if (catchableFly) {
      isEatingRef.current = true;

      const dx = catchableFly.position.x - frogX;
      const dy = catchableFly.position.y - frogY;
      const angleRad = Math.atan2(dy, dx);
      const angleDeg = `${angleRad * (180 / Math.PI)}deg`;
      const dist = Math.sqrt(dx * dx + dy * dy);

      setTongueTarget({ angle: angleDeg, length: dist });

      // Animate tongue
      Animated.sequence([
        Animated.timing(tongueAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: false, // width doesn't support native driver
        }),
        Animated.timing(tongueAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: false,
        }),
      ]).start(() => {
        isEatingRef.current = false;
        setTongueTarget(null);
      });

      // Eat the fly after tongue extends
      setTimeout(() => {
        eatFly(catchableFly.id);
      }, 100);
    }
  }, [flies, index, eatFly, tongueAnim]);

  // Combine breathing and boop scaling
  const combinedScale = Animated.multiply(scaleAnim, boopAnim);

  return (
    <Animated.View
      style={[
        styles.frogContainer,
        {
          transform: [
            { scale: combinedScale },
            { translateX: positionAnim.x },
            { translateY: positionAnim.y },
          ],
        },
      ]}
    >
      {/* Tongue */}
      {tongueTarget && (
        <View style={[styles.tongueWrapper, { transform: [{ rotate: tongueTarget.angle }] }]}>
          <Animated.View
            style={[
              styles.tongue,
              {
                width: tongueAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, tongueTarget.length]
                })
              }
            ]}
          />
        </View>
      )}

      <View style={[styles.frogBody, { backgroundColor: frog.color }]} />
      <Text style={styles.emoji}>{MOOD_EMOJIS[frog.mood]}</Text>
      <Text style={styles.name}>{frog.name}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frogContainer: {
    position: "absolute",
    alignItems: "center",
    width: 60,
    height: 60,
    bottom: 20,
    // Ensure tongue doesn't get clipped if it goes outside
    zIndex: 10,
  },
  frogBody: {
    width: 50,
    height: 30,
    borderRadius: 15,
    zIndex: 2,
  },
  emoji: {
    fontSize: 24,
    position: "absolute",
    top: -15,
    zIndex: 3,
  },
  name: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
    marginTop: 5,
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
    zIndex: 3,
  },
  tongueWrapper: {
    position: "absolute",
    top: 15, // Center of body (height 30)
    left: 30, // Center of body (width 60 / 2)
    width: 0,
    height: 0,
    zIndex: 1,
    overflow: "visible",
  },
  tongue: {
    height: 4,
    backgroundColor: "#FF69B4", // Pink
    borderRadius: 2,
    marginTop: -2, // Center vertically
  },
});
