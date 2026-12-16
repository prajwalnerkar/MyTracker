import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { Formik } from 'formik';
import * as Yup from 'yup';

import { useAuthStore } from '../store/authStore';

const loginValidationSchema = Yup.object({
  identifier: Yup.string().trim().required('Username or Email is required'),
  password: Yup.string().required('Password is required'),
});

const registerValidationSchema = Yup.object({
  name: Yup.string().trim().required('Full name is required'),
  username: Yup.string().trim().required('Username is required'),
  email: Yup.string()
    .trim()
    .email('Enter a valid email')
    .required('Email is required'),
  password: Yup.string()
    .min(8, 'Password must be at least 8 characters')
    .required('Password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords must match')
    .required('Confirm your password'),
});

const getFirebaseAuthErrorMessage = (error: any, fallback: string): string => {
  switch (error?.code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 8 characters.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email/username or password.';

    default:
      return error?.message || fallback;
  }
};

const AuthScreen = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const login = useAuthStore(state => state.login);
  const register = useAuthStore(state => state.register);

  const handleAuthSubmit = async (values: {
    identifier: string;
    name: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      if (isLogin) {
        await login(values.identifier.trim(), values.password);
        console.log('Login successful');
      } else {
        await register({
          name: values.name.trim(),
          username: values.username.trim(),
          email: values.email.trim(),
          password: values.password,
          confirm_password: values.confirmPassword,
        });

        console.log('Registration successful');
        setSuccessMessage('Registration successful. Please log in.');
        setIsLogin(true);
      }
    } catch (error: any) {
      console.log(
        'FULL FIREBASE ERROR:',
        JSON.stringify(error, Object.getOwnPropertyNames(error), 2),
      );

      setErrorMessage(
        getFirebaseAuthErrorMessage(
          error,
          isLogin
            ? 'Login failed. Check your credentials.'
            : 'Registration failed. Please try again.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={styles.title}>MyTracker</Text>

          <Text style={styles.subtitle}>
            {isLogin
              ? 'Welcome back! Please log in.'
              : 'Create your MyTracker account.'}
          </Text>

          <View style={styles.switchContainer}>
            <TouchableOpacity
              style={[
                styles.switchButton,
                isLogin && styles.activeSwitchButton,
              ]}
              onPress={() => {
                setIsLogin(true);
                setErrorMessage('');
                setSuccessMessage('');
                setShowPassword(false);
                setShowConfirmPassword(false);
              }}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Text
                style={[styles.switchText, isLogin && styles.activeSwitchText]}
              >
                Login
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.switchButton,
                !isLogin && styles.activeSwitchButton,
              ]}
              onPress={() => {
                setIsLogin(false);
                setErrorMessage('');
                setSuccessMessage('');
                setShowPassword(false);
                setShowConfirmPassword(false);
              }}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Text
                style={[styles.switchText, !isLogin && styles.activeSwitchText]}
              >
                Register
              </Text>
            </TouchableOpacity>
          </View>

          <Formik
            key={isLogin ? 'login' : 'register'}
            initialValues={{
              identifier: '',
              name: '',
              username: '',
              email: '',
              password: '',
              confirmPassword: '',
            }}
            validationSchema={
              isLogin ? loginValidationSchema : registerValidationSchema
            }
            onSubmit={handleAuthSubmit}
          >
            {({
              values,
              errors,
              touched,
              handleChange,
              handleBlur,
              handleSubmit,
            }) => (
              <>
                {!isLogin && (
                  <>
                    <TextInput
                      placeholder="Full Name"
                      placeholderTextColor="#64748B"
                      style={styles.input}
                      value={values.name}
                      onChangeText={handleChange('name')}
                      onBlur={handleBlur('name')}
                      selectionColor="#2563EB"
                    />

                    {touched.name && errors.name && (
                      <Text style={styles.error}>{errors.name}</Text>
                    )}

                    <TextInput
                      placeholder="Username"
                      placeholderTextColor="#64748B"
                      autoCapitalize="none"
                      style={styles.input}
                      value={values.username}
                      onChangeText={handleChange('username')}
                      onBlur={handleBlur('username')}
                      selectionColor="#2563EB"
                    />

                    {touched.username && errors.username && (
                      <Text style={styles.error}>{errors.username}</Text>
                    )}

                    <TextInput
                      placeholder="Email"
                      placeholderTextColor="#64748B"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                      value={values.email}
                      onChangeText={handleChange('email')}
                      onBlur={handleBlur('email')}
                      selectionColor="#2563EB"
                    />

                    {touched.email && errors.email && (
                      <Text style={styles.error}>{errors.email}</Text>
                    )}
                  </>
                )}

                {isLogin && (
                  <>
                    <TextInput
                      placeholder="Username or Email"
                      placeholderTextColor="#64748B"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                      value={values.identifier}
                      onChangeText={handleChange('identifier')}
                      onBlur={handleBlur('identifier')}
                      selectionColor="#2563EB"
                    />

                    {touched.identifier && errors.identifier && (
                      <Text style={styles.error}>{errors.identifier}</Text>
                    )}
                  </>
                )}

                <View style={styles.passwordContainer}>
                  <TextInput
                    placeholder="Password"
                    placeholderTextColor="#64748B"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    style={styles.passwordInput}
                    value={values.password}
                    onChangeText={handleChange('password')}
                    onBlur={handleBlur('password')}
                    selectionColor="#2563EB"
                  />

                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.showPasswordText}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {touched.password && errors.password && (
                  <Text style={styles.error}>{errors.password}</Text>
                )}

                {!isLogin && (
                  <>
                    <View style={styles.passwordContainer}>
                      <TextInput
                        placeholder="Confirm Password"
                        placeholderTextColor="#64748B"
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        style={styles.passwordInput}
                        value={values.confirmPassword}
                        onChangeText={handleChange('confirmPassword')}
                        onBlur={handleBlur('confirmPassword')}
                        selectionColor="#2563EB"
                      />

                      <TouchableOpacity
                        onPress={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        activeOpacity={0.7}
                      >
                        <Text style={styles.showPasswordText}>
                          {showConfirmPassword ? 'Hide' : 'Show'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {touched.confirmPassword && errors.confirmPassword && (
                      <Text style={styles.error}>{errors.confirmPassword}</Text>
                    )}
                  </>
                )}

                {successMessage !== '' && (
                  <Text style={styles.successMessage}>{successMessage}</Text>
                )}

                {errorMessage !== '' && (
                  <Text style={styles.errorMessage}>{errorMessage}</Text>
                )}

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    isLoading && styles.disabledButton,
                  ]}
                  onPress={() => handleSubmit()}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitText}>
                      {isLogin ? 'Login' : 'Register'}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </Formik>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default AuthScreen;

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#F0F8FF',
  },

  scrollContainer: {
    flexGrow: 1,
  },

  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 25,
    backgroundColor: '#F0F8FF',
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#111827',
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 25,
  },

  switchContainer: {
    flexDirection: 'row',
    marginBottom: 25,
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    overflow: 'hidden',
  },

  switchButton: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
  },

  activeSwitchButton: {
    backgroundColor: '#03791C',
  },

  switchText: {
    color: '#111827',
    fontWeight: '600',
    fontSize: 14,
  },

  activeSwitchText: {
    color: '#FFFFFF',
  },

  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 13,
    marginBottom: 8,
    color: '#111827',
    fontSize: 15,
  },

  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    marginBottom: 8,
    paddingHorizontal: 13,
  },

  passwordInput: {
    flex: 1,
    paddingVertical: 13,
    color: '#111827',
    fontSize: 15,
  },

  showPasswordText: {
    color: '#111827',
    fontWeight: '600',
    fontSize: 14,
    paddingLeft: 10,
    paddingVertical: 10,
  },

  error: {
    color: '#DC2626',
    fontSize: 12,
    marginBottom: 8,
  },

  errorMessage: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
    marginVertical: 10,
  },

  successMessage: {
    color: '#15803D',
    fontSize: 14,
    textAlign: 'center',
    marginVertical: 10,
  },

  submitButton: {
    backgroundColor: '#03791C',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },

  disabledButton: {
    opacity: 0.6,
  },

  submitText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
